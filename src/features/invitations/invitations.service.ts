// Invitation rules: public availability (the single eligibility function), slugs, publish.
// Server-only. ADRs: public invitation availability; wedding slug policy.
import { and, count, eq, isNull, like, or } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { AUDIT_ACTIONS, type AuditActor } from '@/features/audit/audit.schema'
import { auditInsert, recordAudit } from '@/features/audit/audit.service'
import { user } from '@/features/auth/auth.table'
import {
  createEmptyContent,
  type InvitationContent,
  invitationContentSchema,
  parseStoredContent,
  publishableContentSchema,
} from '@/features/content/content.schema'
import { getLinkExpiresAt, LINK_EXPIRY_DAYS } from '@/features/content/event-time'
import { guest } from '@/features/guests/guests.table'
import { findUnusableMediaRefs } from '@/features/media/media.service'
import { media } from '@/features/media/media.table'
import { rsvp } from '@/features/rsvp/rsvp.table'
import { wish } from '@/features/wishes/wishes.table'
import { getDb } from '@/server/db'
import { getUniqueViolation } from '@/server/db-errors'
import { env } from '@/server/env'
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

/** A corrupt stored snapshot counts as "not published": unavailable, never a server error. */
function readPublishedSnapshot(stored: unknown) {
  const snapshot = invitationContentSchema.safeParse(stored)
  return snapshot.success ? snapshot.data : null
}

/** For admin lists: `live`, `draft`, or why guests cannot see it. Uses the eligibility function. */
export type InvitationState = 'live' | 'draft' | Exclude<UnavailableReason, 'not_published'>

export function getInvitationState(input: {
  invitation: Omit<AvailabilityInput['invitation'], 'publishedContent'> & {
    /** The stored snapshot as read from the database; validated here. */
    publishedContent: unknown
  }
  owner: AvailabilityInput['owner']
  now: Date
}): InvitationState {
  const availability = getPublicAvailability({
    ...input,
    invitation: {
      ...input.invitation,
      publishedContent: readPublishedSnapshot(input.invitation.publishedContent),
    },
  })
  if (availability.available) return 'live'
  return availability.reason === 'not_published' ? 'draft' : availability.reason
}

/** What a guest may see at `/$weddingSlug`. Never contains content unless available. */
export type PublicInvitation =
  | { state: 'available'; invitationId: string; themeId: string; content: InvitationContent }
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

  const publishedContent = readPublishedSnapshot(row.invitation.publishedContent)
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
  return { state: 'available', invitationId: row.invitation.id, themeId, content: publishedContent }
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

export async function isSlugTaken(slug: string) {
  const [row] = await getDb()
    .select({ id: invitation.id })
    .from(invitation)
    .where(eq(invitation.slug, slug))
    .limit(1)
  return Boolean(row)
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
  | 'owner_has_invitation'
  | 'link_expiry_invalid'
  | 'theme_unavailable'
  | 'suspended'
  | 'access_ended'
  | 'not_publishable'
  | 'draft_conflict'
  | 'media_invalid'
  | 'slug_locked'
  | 'link_ended'
  /** Admin data deletion: the typed address does not match the invitation's. */
  | 'confirmation_mismatch'

export class InvitationError extends Error {
  constructor(
    readonly code: InvitationErrorCode,
    /** For `not_publishable`: the content paths that need attention. */
    readonly issues: string[] = [],
  ) {
    super(code)
  }
}

/** Free pilot access granted when the invitation is created (admin onboarding, M5). */
export type InvitationAccess = {
  activatedAt: Date
  /** Null = no end. */
  expiresAt: Date | null
  source: 'admin_free_pilot'
}

/** Creates a draft invitation. One per owner (unique index): `owner_has_invitation`. */
export async function createInvitation(input: {
  ownerId: string
  themeId: string
  actor: AuditActor
  content?: InvitationContent
  slug?: string
  linkExpiryDays?: number
  access?: InvitationAccess
  /** Written in the same atomic batch as the invitation (e.g. the onboarding audit entry). */
  alongside?: BatchItem<'sqlite'>[]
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
  access?: InvitationAccess
  alongside?: BatchItem<'sqlite'>[]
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
        activatedAt: input.access?.activatedAt,
        accessExpiresAt: input.access?.expiresAt,
        activationSource: input.access?.source,
      }),
      auditInsert({
        actor: input.actor,
        action: AUDIT_ACTIONS.invitationCreated,
        target: { type: 'invitation', id },
      }),
      ...(input.alongside ?? []),
    ])
  } catch (error) {
    const violation = getUniqueViolation(error)
    if (violation === 'invitation.slug') throw new InvitationError('slug_taken')
    if (violation === 'invitation.owner_id') throw new InvitationError('owner_has_invitation')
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
  // Checked on save too; again here because a media file can be deleted after the last save.
  const unusable = await findUnusableMediaRefs({ invitationId: row.id, content: result.data })
  if (unusable.length > 0) throw new InvitationError('media_invalid', unusable)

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

// ---------------------------------------------------------------------------------------
// Admin actions (M5). Callers must have checked the admin role (requireAdmin).
// ---------------------------------------------------------------------------------------

async function getInvitationById(invitationId: string) {
  const [row] = await getDb()
    .select()
    .from(invitation)
    .where(eq(invitation.id, invitationId))
    .limit(1)
  if (!row) throw new InvitationError('not_found')
  return row
}

/** Hides (or shows again) one invitation for guests; the owner's account is unaffected. */
export async function setInvitationSuspended(input: {
  invitationId: string
  suspended: boolean
  actor: AuditActor
  now: Date
}) {
  const row = await getInvitationById(input.invitationId)
  if (Boolean(row.suspendedAt) === input.suspended) return
  await getDb().batch([
    getDb()
      .update(invitation)
      .set({ suspendedAt: input.suspended ? input.now : null })
      .where(eq(invitation.id, row.id)),
    auditInsert({
      actor: input.actor,
      action: input.suspended
        ? AUDIT_ACTIONS.invitationSuspended
        : AUDIT_ACTIONS.invitationActivated,
      target: { type: 'invitation', id: row.id },
    }),
  ])
}

/** Changes when free pilot access ends (null = no end). Checked by the eligibility function. */
export async function setInvitationAccess(input: {
  invitationId: string
  expiresAt: Date | null
  actor: AuditActor
}) {
  const row = await getInvitationById(input.invitationId)
  await getDb().batch([
    getDb()
      .update(invitation)
      .set({ accessExpiresAt: input.expiresAt })
      .where(eq(invitation.id, row.id)),
    auditInsert({
      actor: input.actor,
      action: AUDIT_ACTIONS.invitationAccessChanged,
      target: { type: 'invitation', id: row.id },
      metadata: { accessExpiresAt: input.expiresAt?.toISOString() ?? null },
    }),
  ])
}

/**
 * D11 (P13): on the customer's request, the admin deletes everything guests and the customer
 * put into the invitation: guests, RSVPs, wishes, media (rows and files) and the content. The
 * account and the invitation's address stay, as an empty unpublished draft. One batch, audited
 * with the counts (no personal data). `confirmSlug` must repeat the address (typed by the admin).
 */
export async function deleteInvitationData(input: {
  invitationId: string
  confirmSlug: string
  actor: AuditActor
}) {
  const row = await getInvitationById(input.invitationId)
  if (input.confirmSlug.trim() !== row.slug) throw new InvitationError('confirmation_mismatch')
  const db = getDb()
  const countRows = async (table: typeof guest | typeof rsvp | typeof wish) => {
    const [result] = await db
      .select({ total: count() })
      .from(table)
      .where(eq(table.invitationId, row.id))
    return result?.total ?? 0
  }
  const files = await db
    .select({ key: media.key })
    .from(media)
    .where(eq(media.invitationId, row.id))
  const counts = {
    guests: await countRows(guest),
    rsvps: await countRows(rsvp),
    wishes: await countRows(wish),
    media: files.length,
  }

  // Children first: every reference is ON DELETE RESTRICT.
  await db.batch([
    db.delete(wish).where(eq(wish.invitationId, row.id)),
    db.delete(rsvp).where(eq(rsvp.invitationId, row.id)),
    db.delete(guest).where(eq(guest.invitationId, row.id)),
    db.delete(media).where(eq(media.invitationId, row.id)),
    db
      .update(invitation)
      .set({
        status: 'draft',
        draftContent: createEmptyContent(),
        draftRevision: row.draftRevision + 1,
        publishedContent: null,
        publishedThemeId: null,
        shareMessage: null,
      })
      .where(eq(invitation.id, row.id)),
    auditInsert({
      actor: input.actor,
      action: AUDIT_ACTIONS.invitationDataDeleted,
      target: { type: 'invitation', id: row.id },
      metadata: counts,
    }),
  ])
  // After the rows: a leftover file without a row is never served (serving needs the row).
  if (files.length > 0) {
    try {
      await env.MEDIA.delete(files.map((file) => file.key))
    } catch (error) {
      // The keys are random (not personal data) and the rows are gone: log them for clean-up.
      console.error('Invitation data: media files could not be deleted from R2.', {
        invitationId: row.id,
        keys: files.map((file) => file.key),
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
  return counts
}

// ---------------------------------------------------------------------------------------
// Customer editor (M7). Every function finds the invitation through the signed-in owner, so a
// customer can only ever read or change their own.
// ---------------------------------------------------------------------------------------

async function getOwnInvitationWithOwner(ownerId: string) {
  const [row] = await getDb()
    .select({ invitation, owner: { banned: user.banned, banExpires: user.banExpires } })
    .from(invitation)
    .innerJoin(user, eq(user.id, invitation.ownerId))
    .where(eq(invitation.ownerId, ownerId))
    .limit(1)
  if (!row) throw new InvitationError('not_found')
  return row
}

/** Everything the dashboard and editor show about the customer's invitation. */
export async function getEditorState(input: { ownerId: string; now: Date }) {
  const { invitation: row, owner } = await getOwnInvitationWithOwner(input.ownerId)
  const draft = parseStoredContent(row.draftContent)
  const published = readPublishedSnapshot(row.publishedContent)
  const state = getInvitationState({ invitation: row, owner, now: input.now })
  return {
    invitationId: row.id,
    slug: row.slug,
    themeId: row.themeId,
    state,
    draft,
    draftRevision: row.draftRevision,
    everPublished: row.publishedAt !== null,
    publishedAt: row.publishedAt,
    /** The draft or theme differs from what guests see (or nothing is published yet). */
    hasUnpublishedChanges:
      !published ||
      row.status !== 'published' ||
      row.publishedThemeId !== row.themeId ||
      JSON.stringify(published) !== JSON.stringify(draft),
    linkExpiryDays: row.linkExpiryDays,
    linkExpiresAt: getLinkExpiresAt((published ?? draft).events, row.linkExpiryDays),
    accessExpiresAt: row.accessExpiresAt,
    /** Message for sharing guest links (M8a); null = default template. */
    shareMessage: row.shareMessage,
  }
}

/**
 * Saves the customer's share message (M8a); null goes back to the default template. Guests'
 * links are unaffected: the message is only text around them.
 */
export async function setShareMessage(input: { ownerId: string; message: string | null }) {
  const updated = await getDb()
    .update(invitation)
    .set({ shareMessage: input.message })
    .where(eq(invitation.ownerId, input.ownerId))
    .returning({ id: invitation.id })
  if (updated.length === 0) throw new InvitationError('not_found')
  return {}
}

/**
 * Autosave. Refused with `draft_conflict` when another device saved since `baseRevision`, and
 * with `media_invalid` when the content points at media this invitation may not use.
 */
export async function saveDraft(input: {
  ownerId: string
  content: InvitationContent
  baseRevision: number
}) {
  const { invitation: row } = await getOwnInvitationWithOwner(input.ownerId)
  const unusable = await findUnusableMediaRefs({ invitationId: row.id, content: input.content })
  if (unusable.length > 0) throw new InvitationError('media_invalid', unusable)

  const saved = await getDb()
    .update(invitation)
    .set({ draftContent: input.content, draftRevision: input.baseRevision + 1 })
    .where(
      and(
        eq(invitation.id, row.id),
        eq(invitation.ownerId, input.ownerId),
        eq(invitation.draftRevision, input.baseRevision),
      ),
    )
    .returning({ revision: invitation.draftRevision })
  if (saved.length === 0) throw new InvitationError('draft_conflict')
  return { draftRevision: input.baseRevision + 1 }
}

/** The draft's theme. Content is never touched (AC-03); guests keep the published theme. */
export async function changeTheme(input: { ownerId: string; themeId: string }) {
  if (!findTheme(input.themeId)) throw new InvitationError('theme_unavailable')
  const { invitation: row } = await getOwnInvitationWithOwner(input.ownerId)
  if (row.themeId === input.themeId) return
  await getDb().batch([
    getDb()
      .update(invitation)
      .set({ themeId: input.themeId })
      .where(and(eq(invitation.id, row.id), eq(invitation.ownerId, input.ownerId))),
    auditInsert({
      actor: { type: 'user', userId: input.ownerId },
      action: AUDIT_ACTIONS.invitationThemeChanged,
      target: { type: 'invitation', id: row.id },
      metadata: { themeId: input.themeId },
    }),
  ])
}

/** Only before the first publish: shared links must keep working (ADR: wedding slug policy). */
export async function changeSlug(input: { ownerId: string; slug: string }) {
  const { invitation: row } = await getOwnInvitationWithOwner(input.ownerId)
  if (row.publishedAt) throw new InvitationError('slug_locked')
  if (row.slug === input.slug) return
  if (!slugSchema.safeParse(input.slug).success) throw new InvitationError('slug_invalid')
  let changed: { id: string }[]
  try {
    // The publish check is part of the update itself, so a publish landing in between wins.
    changed = await getDb()
      .update(invitation)
      .set({ slug: input.slug })
      .where(
        and(
          eq(invitation.id, row.id),
          eq(invitation.ownerId, input.ownerId),
          isNull(invitation.publishedAt),
        ),
      )
      .returning({ id: invitation.id })
  } catch (error) {
    if (getUniqueViolation(error) === 'invitation.slug') throw new InvitationError('slug_taken')
    throw error
  }
  if (changed.length === 0) throw new InvitationError('slug_locked')
  // After the change (not batched, so a refused change is never audited); if this fails the
  // request fails and the admin sees no entry for a change that did happen: acceptable here.
  await recordAudit({
    actor: { type: 'user', userId: input.ownerId },
    action: AUDIT_ACTIONS.invitationSlugChanged,
    target: { type: 'invitation', id: row.id },
  })
}

/** 2–7 days after the last event; changeable while the link has not ended yet (Yato, M4). */
export async function setLinkExpiryDays(input: { ownerId: string; days: number; now: Date }) {
  if (!linkExpiryDaysSchema.safeParse(input.days).success) {
    throw new InvitationError('link_expiry_invalid')
  }
  const { invitation: row, owner } = await getOwnInvitationWithOwner(input.ownerId)
  if (getInvitationState({ invitation: row, owner, now: input.now }) === 'link_ended') {
    throw new InvitationError('link_ended')
  }
  if (row.linkExpiryDays === input.days) return
  await getDb().batch([
    getDb()
      .update(invitation)
      .set({ linkExpiryDays: input.days })
      .where(and(eq(invitation.id, row.id), eq(invitation.ownerId, input.ownerId))),
    auditInsert({
      actor: { type: 'user', userId: input.ownerId },
      action: AUDIT_ACTIONS.invitationLinkExpiryChanged,
      target: { type: 'invitation', id: row.id },
      metadata: { days: input.days },
    }),
  ])
}

/** The draft as the customer's preview shows it (with the draft's theme). */
export async function getDraftPreview(input: { ownerId: string }) {
  const { invitation: row } = await getOwnInvitationWithOwner(input.ownerId)
  return {
    invitationId: row.id,
    themeId: row.themeId,
    content: parseStoredContent(row.draftContent),
  }
}
