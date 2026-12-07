// Admin customer management (M5): onboarding, search, suspension, access links. Server-only.
// Every function assumes the caller already passed requireAdmin (customers.fn.ts).

import { APIError } from 'better-auth/api'
import { and, desc, eq, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import { AUDIT_ACTIONS, type AuditActor } from '@/features/audit/audit.schema'
import { auditInsert } from '@/features/audit/audit.service'
import { createPasswordLink } from '@/features/auth/auth.service'
import { account, session, user } from '@/features/auth/auth.table'
import { ROLES } from '@/features/auth/roles'
import { createEmptyContent } from '@/features/content/content.schema'
import { getEndOfDay, getLastDayBefore } from '@/features/content/event-time'
import {
  createInvitation,
  getInvitationState,
  InvitationError,
  type InvitationState,
  isSlugTaken,
  setInvitationAccess,
} from '@/features/invitations/invitations.service'
import { invitation } from '@/features/invitations/invitations.table'
import { auth } from '@/server/auth'
import { getDb } from '@/server/db'
import { getUniqueViolation, isForeignKeyViolation } from '@/server/db-errors'
import { findTheme } from '@/themes/registry'
import type { CreateCustomerInput } from './customers.schema'

// Access dates are entered and shown as calendar days in WIB (where the team works).
const ACCESS_TIME_ZONE = 'Asia/Jakarta'
const LIST_LIMIT = 100

export type CustomerErrorCode =
  | 'not_found'
  /** Email already belongs to a customer with an invitation. */
  | 'email_onboarded'
  | 'email_admin'
  | 'email_banned'
  /** A customer with a password but no invitation: needs a manual check. */
  | 'email_activated'
  /** Lost a race with a concurrent onboarding of the same customer. */
  | 'onboarding_in_progress'
  | 'slug_taken'
  | 'theme_unavailable'
  | 'access_date_past'
  | 'suspended'

export class CustomerError extends Error {
  constructor(readonly code: CustomerErrorCode) {
    super(code)
  }
}

/** Account status shown to the admin. `invited` = has not set a password yet. */
export type CustomerStatus = 'invited' | 'active' | 'suspended'

/** `YYYY-MM-DD` (inclusive, WIB) → the moment access ends; '' → no end. */
export function accessEndsOnToDate(accessEndsOn: string, now: Date): Date | null {
  if (!accessEndsOn) return null
  const endsAt = getEndOfDay(accessEndsOn, ACCESS_TIME_ZONE)
  if (endsAt <= now) throw new CustomerError('access_date_past')
  return endsAt
}

/** The inverse of `accessEndsOnToDate`, for showing and editing. */
export function accessEndsOnFromDate(expiresAt: Date | null) {
  return expiresAt ? getLastDayBefore(expiresAt, ACCESS_TIME_ZONE) : ''
}

/**
 * Who an onboarding request is for, from the facts in the database (never a stored flag):
 * `resume` = a customer whose onboarding stopped halfway (account, but no invitation, no
 * password, not suspended). See the ADR "Onboarding resumes unfinished customers".
 */
export type OnboardingTarget =
  | { kind: 'new' }
  | { kind: 'resume'; userId: string }
  | { kind: 'taken'; reason: 'onboarded' | 'admin' | 'banned' | 'activated' }

/** `email` must already be normalised (trim + lowercase), like the form schema does. */
export async function classifyOnboardingTarget(email: string): Promise<OnboardingTarget> {
  const [row] = await getDb()
    .select({
      id: user.id,
      role: user.role,
      banned: user.banned,
      passwordAccountId: passwordAccount.id,
      invitationId: invitation.id,
    })
    .from(user)
    .leftJoin(passwordAccount, joinPasswordAccount)
    .leftJoin(invitation, eq(invitation.ownerId, user.id))
    .where(eq(user.email, email))
    .limit(1)
  if (!row) return { kind: 'new' }
  if (row.role !== ROLES.customer) return { kind: 'taken', reason: 'admin' }
  if (row.invitationId) return { kind: 'taken', reason: 'onboarded' }
  // Retrying onboarding must never become a way around a suspension.
  if (row.banned) return { kind: 'taken', reason: 'banned' }
  if (row.passwordAccountId) return { kind: 'taken', reason: 'activated' }
  return { kind: 'resume', userId: row.id }
}

const TAKEN_ERRORS = {
  onboarded: 'email_onboarded',
  admin: 'email_admin',
  banned: 'email_banned',
  activated: 'email_activated',
} as const satisfies Record<string, CustomerErrorCode>

/**
 * Onboarding (AC-01): the customer account, their draft invitation with free pilot access,
 * and a single-use invite link the admin sends manually.
 *
 * Better Auth creates the account outside our D1 batch, so a request can stop halfway (e.g.
 * the Worker dies). Running onboarding again for the same email then resumes that customer
 * instead of failing. Races are settled by the UNIQUE constraints, not by the pre-checks.
 */
export async function createCustomerWithInvitation(
  input: CreateCustomerInput & { actor: AuditActor; now: Date },
) {
  if (!findTheme(input.themeId)) throw new CustomerError('theme_unavailable')
  const accessExpiresAt = accessEndsOnToDate(input.accessEndsOn, input.now)

  const target = await classifyOnboardingTarget(input.email)
  if (target.kind === 'taken') throw new CustomerError(TAKEN_ERRORS[target.reason])
  if (await isSlugTaken(input.slug)) throw await slugTakenError(input.email)
  const resumed = target.kind === 'resume'
  const customerId = resumed ? target.userId : await createCustomerAccount(input.email, input.name)

  let invitationId: string
  try {
    const result = await createInvitation({
      ownerId: customerId,
      themeId: input.themeId,
      actor: input.actor,
      content: createEmptyContent(),
      slug: input.slug,
      access: { activatedAt: input.now, expiresAt: accessExpiresAt, source: 'admin_free_pilot' },
      // Committed together with the invitation: never an invitation without its audit entry.
      alongside: [
        ...(resumed
          ? [
              getDb()
                .update(user)
                .set({ name: input.name, updatedAt: input.now })
                .where(and(eq(user.id, customerId), eq(user.role, ROLES.customer))),
            ]
          : []),
        auditInsert({
          actor: input.actor,
          action: AUDIT_ACTIONS.customerCreated,
          target: { type: 'user', id: customerId },
          metadata: { resumed },
        }),
      ],
    })
    invitationId = result.id
  } catch (error) {
    // Only an account this request created may be removed. A resumed customer belongs to an
    // earlier attempt or to a concurrent request that may have just succeeded.
    if (!resumed) await removeUnfinishedAccount(customerId)
    throw await toOnboardingError(error, { customerId, slug: input.slug, resumed })
  }

  // If this fails, the customer is complete; the admin creates a new link from the detail page.
  const inviteLink = await createPasswordLink({
    userId: customerId,
    purpose: 'invite',
    actor: input.actor,
    now: input.now,
  })
  return { customerId, invitationId, inviteLink, resumed }
}

/** Creates the account; losing a race for the same email becomes `onboarding_in_progress`. */
async function createCustomerAccount(email: string, name: string) {
  try {
    const created = await auth.api.createUser({
      body: { email, name, role: ROLES.customer },
    })
    return created.user.id
  } catch (error) {
    const alreadyExists =
      (error instanceof APIError && error.body?.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') ||
      getUniqueViolation(error) === 'user.email'
    if (alreadyExists) throw new CustomerError('onboarding_in_progress')
    throw error
  }
}

/**
 * Best effort: if it fails, the account stays behind as an unfinished customer that the next
 * onboarding attempt resumes. The FK (ON DELETE RESTRICT) refuses to remove an account that
 * already owns an invitation.
 */
async function removeUnfinishedAccount(customerId: string) {
  try {
    await getDb().delete(user).where(eq(user.id, customerId))
  } catch (error) {
    // Ids only: no email or other personal data in logs.
    console.error('Onboarding: could not remove unfinished account; a retry resumes it.', {
      customerId,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

/**
 * The slug pre-check failed. If a concurrent submit for this same email finished in the
 * meantime, that is the real answer: "already onboarded", not "slug taken".
 */
async function slugTakenError(email: string) {
  try {
    const target = await classifyOnboardingTarget(email)
    const onboardedMeanwhile = target.kind === 'taken' && target.reason === 'onboarded'
    return new CustomerError(onboardedMeanwhile ? 'email_onboarded' : 'slug_taken')
  } catch {
    // The lookup only refines the message; never replace the slug answer with a DB error.
    return new CustomerError('slug_taken')
  }
}

async function toOnboardingError(
  error: unknown,
  attempt: { customerId: string; slug: string; resumed: boolean },
) {
  if (error instanceof InvitationError && error.code === 'slug_taken') {
    // A double submit: the same request already got this slug for this very customer.
    const holderId = await findSlugHolder(attempt.slug)
    return new CustomerError(
      holderId === attempt.customerId ? 'onboarding_in_progress' : 'slug_taken',
    )
  }
  // Another request onboarded this customer at the same time.
  if (error instanceof InvitationError && error.code === 'owner_has_invitation') {
    return new CustomerError('onboarding_in_progress')
  }
  // Only a resumed account can disappear underneath us (the request that created it removed
  // it); the invitation insert then fails on its foreign key to the owner.
  if (attempt.resumed && isForeignKeyViolation(error)) {
    return new CustomerError('onboarding_in_progress')
  }
  return error
}

/** Null when the lookup itself fails: then the caller keeps reporting `slug_taken`. */
async function findSlugHolder(slug: string) {
  try {
    const [holder] = await getDb()
      .select({ ownerId: invitation.ownerId })
      .from(invitation)
      .where(eq(invitation.slug, slug))
      .limit(1)
    return holder?.ownerId ?? null
  } catch {
    return null
  }
}

/** Admin changes when free pilot access ends; `accessEndsOn` is a WIB day or '' (no end). */
export async function changeInvitationAccess(input: {
  invitationId: string
  accessEndsOn: string
  actor: AuditActor
  now: Date
}) {
  await setInvitationAccess({
    invitationId: input.invitationId,
    expiresAt: accessEndsOnToDate(input.accessEndsOn, input.now),
    actor: input.actor,
  })
}

/** LIKE pattern for user input: `%`, `_` and `\` match literally. */
function containsPattern(search: string) {
  return `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

// The customer's password login, if they have set one (Better Auth keeps at most one
// credential account per user, so joining it never duplicates rows).
const passwordAccount = alias(account, 'password_account')
const joinPasswordAccount = and(
  eq(passwordAccount.userId, user.id),
  eq(passwordAccount.providerId, 'credential'),
)

function customerStatus(row: {
  banned: boolean | null
  passwordAccountId: string | null
}): CustomerStatus {
  if (row.banned) return 'suspended'
  return row.passwordAccountId ? 'active' : 'invited'
}

/** Customer accounts with their (at most one) invitation. Callers add `.where(...)`. */
function selectCustomers() {
  return getDb()
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      banned: user.banned,
      banExpires: user.banExpires,
      passwordAccountId: passwordAccount.id,
      invitation: {
        id: invitation.id,
        slug: invitation.slug,
        themeId: invitation.themeId,
        status: invitation.status,
        publishedContent: invitation.publishedContent,
        publishedAt: invitation.publishedAt,
        linkExpiryDays: invitation.linkExpiryDays,
        suspendedAt: invitation.suspendedAt,
        activatedAt: invitation.activatedAt,
        accessExpiresAt: invitation.accessExpiresAt,
      },
    })
    .from(user)
    .leftJoin(passwordAccount, joinPasswordAccount)
    .leftJoin(invitation, eq(invitation.ownerId, user.id))
    .$dynamic()
}

type CustomerRow = Awaited<ReturnType<typeof selectCustomers>>[number]

/** The admin's view of a customer: never includes invitation content. */
function toCustomerSummary(row: CustomerRow, now: Date) {
  const owner = { banned: row.banned, banExpires: row.banExpires }
  const item = row.invitation
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt,
    status: customerStatus(row),
    invitation: item
      ? {
          id: item.id,
          slug: item.slug,
          themeId: item.themeId,
          state: getInvitationState({
            invitation: {
              status: item.status,
              publishedContent: item.publishedContent,
              suspendedAt: item.suspendedAt,
              accessExpiresAt: item.accessExpiresAt,
              linkExpiryDays: item.linkExpiryDays,
            },
            owner,
            now,
          }),
          suspended: Boolean(item.suspendedAt),
          publishedAt: item.publishedAt,
          activatedAt: item.activatedAt,
          accessEndsOn: accessEndsOnFromDate(item.accessExpiresAt),
        }
      : null,
  }
}

export type CustomerSummary = ReturnType<typeof toCustomerSummary>
export type { InvitationState }

/** Newest first; `search` matches name, email or invitation slug. */
export async function listCustomers(input: { search?: string; now: Date }) {
  const search = input.search?.trim().toLowerCase()
  const matches = search
    ? or(
        sql`lower(${user.name}) like ${containsPattern(search)} escape '\\'`,
        sql`lower(${user.email}) like ${containsPattern(search)} escape '\\'`,
        sql`${invitation.slug} like ${containsPattern(search)} escape '\\'`,
      )
    : undefined
  const rows = await selectCustomers()
    .where(and(eq(user.role, ROLES.customer), matches))
    .orderBy(desc(user.createdAt))
    .limit(LIST_LIMIT + 1)
  return {
    customers: rows.slice(0, LIST_LIMIT).map((row) => toCustomerSummary(row, input.now)),
    truncated: rows.length > LIST_LIMIT,
  }
}

export async function getCustomer(input: { customerId: string; now: Date }) {
  const [row] = await selectCustomers()
    .where(and(eq(user.id, input.customerId), eq(user.role, ROLES.customer)))
    .limit(1)
  if (!row) throw new CustomerError('not_found')
  return toCustomerSummary(row, input.now)
}

/** Only customers: admins are never managed through these functions. */
async function requireCustomerAccount(customerId: string) {
  const [row] = await getDb()
    .select({ id: user.id, banned: user.banned, passwordAccountId: passwordAccount.id })
    .from(user)
    .leftJoin(passwordAccount, joinPasswordAccount)
    .where(and(eq(user.id, customerId), eq(user.role, ROLES.customer)))
    .limit(1)
  if (!row) throw new CustomerError('not_found')
  return row
}

export async function renameCustomer(input: {
  customerId: string
  name: string
  actor: AuditActor
}) {
  const customer = await requireCustomerAccount(input.customerId)
  await getDb().batch([
    getDb().update(user).set({ name: input.name }).where(eq(user.id, customer.id)),
    auditInsert({
      actor: input.actor,
      action: AUDIT_ACTIONS.customerRenamed,
      target: { type: 'user', id: customer.id },
    }),
  ])
}

/**
 * Suspends (or reactivates) a customer account: no sign-in, existing sessions end, and the
 * eligibility function hides all their invitations. Same columns as Better Auth's ban.
 */
export async function setCustomerSuspended(input: {
  customerId: string
  suspended: boolean
  actor: AuditActor
}) {
  const customer = await requireCustomerAccount(input.customerId)
  if (Boolean(customer.banned) === input.suspended) return
  const setBanned = getDb()
    .update(user)
    .set({ banned: input.suspended, banReason: null, banExpires: null, updatedAt: new Date() })
    .where(eq(user.id, customer.id))
  const target = { type: 'user', id: customer.id } as const
  if (input.suspended) {
    await getDb().batch([
      setBanned,
      getDb().delete(session).where(eq(session.userId, customer.id)),
      auditInsert({ actor: input.actor, action: AUDIT_ACTIONS.customerSuspended, target }),
    ])
  } else {
    await getDb().batch([
      setBanned,
      auditInsert({ actor: input.actor, action: AUDIT_ACTIONS.customerActivated, target }),
    ])
  }
}

/**
 * A new single-use link to set a password: an invite (72 h) if the customer never set one,
 * otherwise a reset (1 h). Revokes earlier links. Refused while the account is suspended.
 */
export async function createAccessLink(input: {
  customerId: string
  actor: AuditActor
  now: Date
}) {
  const customer = await requireCustomerAccount(input.customerId)
  if (customer.banned) throw new CustomerError('suspended')
  const purpose = customer.passwordAccountId ? 'reset' : 'invite'
  const link = await createPasswordLink({
    userId: customer.id,
    purpose,
    actor: input.actor,
    now: input.now,
  })
  return { ...link, purpose }
}

/** Counts for the admin overview (ADM-01), as of `now`. */
export async function getAdminOverview(now: Date) {
  const rows = await selectCustomers().where(eq(user.role, ROLES.customer))
  const customers = rows.map((row) => toCustomerSummary(row, now))
  const states = customers.flatMap((customer) =>
    customer.invitation ? [customer.invitation.state] : [],
  )
  const count = (predicate: (state: InvitationState) => boolean) => states.filter(predicate).length
  return {
    asOf: now,
    customers: {
      total: customers.length,
      invited: customers.filter((customer) => customer.status === 'invited').length,
      suspended: customers.filter((customer) => customer.status === 'suspended').length,
    },
    invitations: {
      live: count((state) => state === 'live'),
      draft: count((state) => state === 'draft'),
      ended: count((state) => state === 'link_ended' || state === 'access_ended'),
      hidden: count((state) => state === 'suspended' || state === 'owner_suspended'),
    },
    themeUsage: countByTheme(customers),
  }
}

function countByTheme(customers: CustomerSummary[]) {
  const usage: Record<string, number> = {}
  for (const customer of customers) {
    const themeId = customer.invitation?.themeId
    if (themeId) usage[themeId] = (usage[themeId] ?? 0) + 1
  }
  return usage
}
