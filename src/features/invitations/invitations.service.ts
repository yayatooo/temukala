// Invitation rules: public availability (the single eligibility function), slugs, publish.
// Server-only. ADRs: public invitation availability; wedding slug policy.
import { and, eq, like, or } from 'drizzle-orm'
import { AUDIT_ACTIONS, type AuditActor } from '@/features/audit/audit.schema'
import { auditInsert } from '@/features/audit/audit.service'
import { user } from '@/features/auth/auth.table'
import {
  createEmptyContent,
  type InvitationContent,
  invitationContentSchema,
  publishableContentSchema,
} from '@/features/content/content.schema'
import { getLinkExpiresAt, LINK_EXPIRY_DAYS } from '@/features/content/event-time'
import { getDb } from '@/server/db'
import { findTheme } from '@/themes/registry'
import { linkExpiryDaysSchema, normalizeSlug, SLUG_LENGTH, slugSchema } from './invitations.schema'
import { type Invitation, invitation } from './invitations.table'

// ---------------------------------------------------------------------------------------
// Public availability (ADR: public invitation availability)
// ---------------------------------------------------------------------------------------

export type UnavailableReason =
  | 'not_published'
  | 'suspended'
  | 'owner_suspended'
  | 'access_ended'
  | 'link_ended'

export type PublicAvailability =
  | { available: true }
  | { available: false; reason: UnavailableReason }

type AvailabilityInput = {
  invitation: Pick<
    Invitation,
    'status' | 'publishedContent' | 'suspendedAt' | 'accessExpiresAt' | 'linkExpiryDays'
  >
  owner: { banned: boolean | null; banExpires: Date | null }
  now: Date
}

/**
 * THE eligibility function: the only place that decides whether guests may see an
 * invitation. Checked on every public request (no scheduled jobs).
 */
export function getPublicAvailability({
  invitation,
  owner,
  now,
}: AvailabilityInput): PublicAvailability {
  if (invitation.status !== 'published' || !invitation.publishedContent) {
    return { available: false, reason: 'not_published' }
  }
  if (invitation.suspendedAt) return { available: false, reason: 'suspended' }
  const ownerBanned = owner.banned === true && (!owner.banExpires || owner.banExpires > now)
  if (ownerBanned) return { available: false, reason: 'owner_suspended' }
  if (invitation.accessExpiresAt && invitation.accessExpiresAt <= now) {
    return { available: false, reason: 'access_ended' }
  }
  const linkExpiresAt = getLinkExpiresAt(
    invitation.publishedContent.events,
    invitation.linkExpiryDays,
  )
  if (linkExpiresAt && linkExpiresAt <= now) return { available: false, reason: 'link_ended' }
  return { available: true }
}

/** What a guest may see at `/$weddingSlug`. Never contains content unless available. */
export type PublicInvitation =
  | { state: 'available'; themeId: string; content: InvitationContent }
  | { state: 'ended' }
  | { state: 'unavailable' }

export async function getPublicInvitationBySlug(
  slug: string,
  now: Date,
): Promise<PublicInvitation> {
  const [row] = await getDb()
    .select({
      invitation,
      owner: { banned: user.banned, banExpires: user.banExpires },
    })
    .from(invitation)
    .innerJoin(user, eq(user.id, invitation.ownerId))
    .where(eq(invitation.slug, slug))
    .limit(1)
  // Unknown slugs and drafts answer the same, so nobody can probe which invitations exist.
  if (!row) return { state: 'unavailable' }

  // Validate the stored snapshot first: a corrupt one is "unavailable", never a server error.
  const snapshot = invitationContentSchema.safeParse(row.invitation.publishedContent)
  const publishedContent = snapshot.success ? snapshot.data : null
  const availability = getPublicAvailability({
    invitation: { ...row.invitation, publishedContent },
    owner: row.owner,
    now,
  })
  if (!availability.available) {
    return availability.reason === 'link_ended' ? { state: 'ended' } : { state: 'unavailable' }
  }

  const themeId = row.invitation.publishedThemeId
  if (!themeId || !findTheme(themeId) || !publishedContent) return { state: 'unavailable' }
  return { state: 'available', themeId, content: publishedContent }
}

// ---------------------------------------------------------------------------------------
// Slugs (ADR: wedding slug policy)
// ---------------------------------------------------------------------------------------

/** "anin-adit" from the couple's nicknames (or names); "undangan" when nothing usable. */
export function suggestSlugBase(content: Pick<InvitationContent, 'couple'>) {
  const names = content.couple.partners
    .map((partner) => (partner.nickname || partner.fullName).split(/\s+/)[0] ?? '')
    .join(' ')
  const base = normalizeSlug(names)
  return slugSchema.safeParse(base).success ? base : 'undangan'
}

/** `base`, or `base-2`, `base-3`, … whichever is free. */
export async function findAvailableSlug(base: string) {
  const trimmedBase = base.slice(0, SLUG_LENGTH.max - 4).replace(/-+$/g, '')
  const taken = new Set(
    (
      await getDb()
        .select({ slug: invitation.slug })
        .from(invitation)
        .where(or(eq(invitation.slug, trimmedBase), like(invitation.slug, `${trimmedBase}-%`)))
    ).map((row) => row.slug),
  )
  if (!taken.has(trimmedBase)) return trimmedBase
  for (let suffix = 2; ; suffix++) {
    const candidate = `${trimmedBase}-${suffix}`
    if (!taken.has(candidate)) return candidate
  }
}

// ---------------------------------------------------------------------------------------
// Create, publish, unpublish
// ---------------------------------------------------------------------------------------

export type InvitationErrorCode =
  | 'not_found'
  | 'slug_invalid'
  | 'slug_taken'
  | 'link_expiry_invalid'
  | 'theme_unavailable'
  | 'suspended'
  | 'access_ended'
  | 'not_publishable'

export class InvitationError extends Error {
  constructor(
    readonly code: InvitationErrorCode,
    /** For `not_publishable`: the content paths that need attention. */
    readonly issues: string[] = [],
  ) {
    super(code)
  }
}

/** Creates a draft invitation (used by admin onboarding, M5). */
export async function createInvitation(input: {
  ownerId: string
  themeId: string
  actor: AuditActor
  content?: InvitationContent
  slug?: string
  linkExpiryDays?: number
}) {
  if (!findTheme(input.themeId)) throw new InvitationError('theme_unavailable')
  const linkExpiryDays = input.linkExpiryDays ?? LINK_EXPIRY_DAYS.default
  if (!linkExpiryDaysSchema.safeParse(linkExpiryDays).success) {
    throw new InvitationError('link_expiry_invalid')
  }
  const content = input.content ?? createEmptyContent()
  if (input.slug !== undefined && !slugSchema.safeParse(input.slug).success) {
    throw new InvitationError('slug_invalid')
  }

  try {
    return await insertInvitation({ ...input, content, linkExpiryDays })
  } catch (error) {
    // A suggested slug can be taken by a concurrent create; suggest once more.
    if (
      input.slug === undefined &&
      error instanceof InvitationError &&
      error.code === 'slug_taken'
    ) {
      return insertInvitation({ ...input, content, linkExpiryDays })
    }
    throw error
  }
}

async function insertInvitation(input: {
  ownerId: string
  themeId: string
  actor: AuditActor
  content: InvitationContent
  slug?: string
  linkExpiryDays: number
}) {
  const slug = input.slug ?? (await findAvailableSlug(suggestSlugBase(input.content)))
  const id = crypto.randomUUID()
  try {
    await getDb().batch([
      getDb().insert(invitation).values({
        id,
        ownerId: input.ownerId,
        slug,
        themeId: input.themeId,
        draftContent: input.content,
        linkExpiryDays: input.linkExpiryDays,
      }),
      auditInsert({
        actor: input.actor,
        action: AUDIT_ACTIONS.invitationCreated,
        target: { type: 'invitation', id },
      }),
    ])
  } catch (error) {
    if (String(error).includes('UNIQUE constraint failed: invitation.slug')) {
      throw new InvitationError('slug_taken')
    }
    throw error
  }
  return { id, slug }
}

/** The customer's own invitation, or `not_found` (never reveals other customers' rows). */
async function getOwnedInvitation(invitationId: string, ownerId: string) {
  const [row] = await getDb()
    .select()
    .from(invitation)
    .where(and(eq(invitation.id, invitationId), eq(invitation.ownerId, ownerId)))
    .limit(1)
  if (!row) throw new InvitationError('not_found')
  return row
}

/**
 * Copies the draft to the published snapshot guests see. Requires: not suspended, pilot
 * access active, an available theme, and publishable content. Audited atomically.
 */
export async function publishInvitation(input: {
  invitationId: string
  ownerId: string
  now: Date
}) {
  const row = await getOwnedInvitation(input.invitationId, input.ownerId)
  if (row.suspendedAt) throw new InvitationError('suspended')
  if (row.accessExpiresAt && row.accessExpiresAt <= input.now) {
    throw new InvitationError('access_ended')
  }
  if (!findTheme(row.themeId)) throw new InvitationError('theme_unavailable')

  const result = publishableContentSchema.safeParse(row.draftContent)
  if (!result.success) {
    throw new InvitationError(
      'not_publishable',
      result.error.issues.map((issue) => issue.path.join('.')),
    )
  }

  await getDb().batch([
    getDb()
      .update(invitation)
      .set({
        status: 'published',
        publishedContent: result.data,
        publishedThemeId: row.themeId,
        publishedAt: input.now,
      })
      .where(and(eq(invitation.id, row.id), eq(invitation.ownerId, input.ownerId))),
    auditInsert({
      actor: { type: 'user', userId: input.ownerId },
      action: AUDIT_ACTIONS.invitationPublished,
      target: { type: 'invitation', id: row.id },
    }),
  ])
}

/** Takes the invitation offline. The snapshot is kept but no longer available. */
export async function unpublishInvitation(input: { invitationId: string; ownerId: string }) {
  const row = await getOwnedInvitation(input.invitationId, input.ownerId)
  if (row.status !== 'published') return
  await getDb().batch([
    getDb()
      .update(invitation)
      .set({ status: 'draft' })
      .where(and(eq(invitation.id, row.id), eq(invitation.ownerId, input.ownerId))),
    auditInsert({
      actor: { type: 'user', userId: input.ownerId },
      action: AUDIT_ACTIONS.invitationUnpublished,
      target: { type: 'invitation', id: row.id },
    }),
  ])
}
