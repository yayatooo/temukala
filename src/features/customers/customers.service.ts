// Admin customer management (M5): onboarding, search, suspension, access links. Server-only.
// Every function assumes the caller already passed requireAdmin (customers.fn.ts).

import { APIError } from 'better-auth/api'
import { and, desc, eq, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import { AUDIT_ACTIONS, type AuditActor } from '@/features/audit/audit.schema'
import { auditInsert, recordAudit } from '@/features/audit/audit.service'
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
import { findTheme } from '@/themes/registry'
import type { CreateCustomerInput } from './customers.schema'

// Access dates are entered and shown as calendar days in WIB (where the team works).
const ACCESS_TIME_ZONE = 'Asia/Jakarta'
const LIST_LIMIT = 100

export type CustomerErrorCode =
  | 'not_found'
  | 'email_taken'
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
 * Onboarding (AC-01): creates the customer account, their draft invitation with free pilot
 * access, and a single-use invite link the admin sends manually. Everything is audited.
 */
export async function createCustomerWithInvitation(
  input: CreateCustomerInput & { actor: AuditActor; now: Date },
) {
  if (!findTheme(input.themeId)) throw new CustomerError('theme_unavailable')
  const accessExpiresAt = accessEndsOnToDate(input.accessEndsOn, input.now)
  if (await isSlugTaken(input.slug)) throw new CustomerError('slug_taken')
  const [existing] = await getDb()
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1)
  if (existing) throw new CustomerError('email_taken')

  // Better Auth writes the user (cannot share a batch). If the invitation then fails (e.g. the
  // slug was taken in the meantime), remove the new account so no half-onboarded customer stays.
  const customerId = await createCustomerAccount(input.email, input.name)
  let invitationId: string
  try {
    const result = await createInvitation({
      ownerId: customerId,
      themeId: input.themeId,
      actor: input.actor,
      content: createEmptyContent(),
      slug: input.slug,
      access: { activatedAt: input.now, expiresAt: accessExpiresAt, source: 'admin_free_pilot' },
    })
    invitationId = result.id
  } catch (error) {
    await getDb().delete(user).where(eq(user.id, customerId))
    if (error instanceof InvitationError && error.code === 'slug_taken') {
      throw new CustomerError('slug_taken')
    }
    throw error
  }

  await recordAudit({
    actor: input.actor,
    action: AUDIT_ACTIONS.customerCreated,
    target: { type: 'user', id: customerId },
  })
  const inviteLink = await createPasswordLink({
    userId: customerId,
    purpose: 'invite',
    actor: input.actor,
    now: input.now,
  })
  return { customerId, invitationId, inviteLink }
}

/** Creates the account; a concurrent onboarding of the same email still ends as `email_taken`. */
async function createCustomerAccount(email: string, name: string) {
  try {
    const created = await auth.api.createUser({
      body: { email, name, role: ROLES.customer },
    })
    return created.user.id
  } catch (error) {
    if (error instanceof APIError && error.body?.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
      throw new CustomerError('email_taken')
    }
    throw error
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
