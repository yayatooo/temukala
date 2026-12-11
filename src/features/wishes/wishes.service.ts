// Wishes (ucapan & doa) on public invitations (M10). Server-only.
//
// Public reads and writes go through the single eligibility function first and only when the
// published content shows wishes. Every refusal a sender could use to probe answers the same
// `unavailable`. Hidden wishes are never public.
import { and, count, desc, eq, isNull, lt, or } from 'drizzle-orm'
import { parseGuestKey } from '@/features/guests/guests.schema'
import { findActiveGuestByKey } from '@/features/guests/guests.service'
import { getPublicInvitationBySlug } from '@/features/invitations/invitations.service'
import { invitation } from '@/features/invitations/invitations.table'
import type { RateLimiter } from '@/features/rsvp/rsvp.service'
import { getDb } from '@/server/db'
import { findTheme } from '@/themes/registry'
import {
  type PublicWish,
  WISH_LIMITS,
  type WishErrorCode,
  wishMessageSchema,
  wishNameSchema,
} from './wishes.schema'
import { wish } from './wishes.table'

export class WishError extends Error {
  constructor(readonly code: WishErrorCode) {
    super(code)
  }
}

/**
 * The rate-limit key for a client address. IPv6 is counted per /64: one connection usually
 * holds a whole /64, so counting single addresses would let one sender rotate endlessly.
 * IPv4 (also written as IPv4-mapped IPv6) is counted per address.
 */
export function rateLimitIpKey(ip: string | null) {
  if (!ip) return 'ip:unknown'
  const value = ip.trim().toLowerCase()
  if (!value.includes(':')) return `ip:${value}`
  // ::ffff:203.0.113.7 is an IPv4 client.
  const lastPart = value.slice(value.lastIndexOf(':') + 1)
  if (lastPart.includes('.')) return `ip:${lastPart}`
  const [head = '', tail] = value.split('::')
  const headParts = head ? head.split(':') : []
  const tailParts = tail ? tail.split(':') : []
  const zeros = Array<string>(Math.max(8 - headParts.length - tailParts.length, 0)).fill('0')
  const groups = [...headParts, ...zeros, ...tailParts]
  const prefix = groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, ''))
  return `ip6:${prefix.join(':')}::/64`
}

/**
 * Flood protection before any database work (ADR: rate-limit public wishes by sender), from
 * the narrowest key to the widest, so a refused sender never uses up the invitation's budget:
 * 1. per IP (generous; every request, so made-up link keys cannot dodge it),
 * 2. per sender (the link key on a personal link, the IP on the general link),
 * 3. per invitation.
 * The IP is only a counting key and is never stored. A filled honeypot (a bot) stops after the
 * IP check and reports `bot: true`, so bots do not use up the sender or invitation budget.
 */
export async function checkWishRateLimit(input: {
  slug: string
  guestKey: string | undefined
  ip: string | null
  honeypot?: string
  limiters: { ip: RateLimiter; sender: RateLimiter; invitation: RateLimiter }
}) {
  const ipKey = rateLimitIpKey(input.ip)
  const ipOk = await input.limiters.ip.limit({ key: `wish:${input.slug}:${ipKey}` })
  if (!ipOk.success) throw new WishError('rate_limited')
  if (input.honeypot) return { bot: true }
  const publicId = input.guestKey ? parseGuestKey(input.guestKey) : null
  const sender = publicId ?? ipKey
  const senderOk = await input.limiters.sender.limit({ key: `wish:${input.slug}:${sender}` })
  if (!senderOk.success) throw new WishError('rate_limited')
  const invitationOk = await input.limiters.invitation.limit({ key: `wish:${input.slug}` })
  if (!invitationOk.success) throw new WishError('rate_limited')
  return { bot: false }
}

/** The invitation, if it is available and its published content shows wishes. */
async function findWishInvitation(slug: string, now: Date) {
  const found = await getPublicInvitationBySlug(slug, now)
  if (found.state !== 'available') return null
  const theme = findTheme(found.themeId)
  const { rsvp } = found.content
  // Wishes live in the RSVP section ("Tampilkan ucapan" in the editor).
  if (!rsvp.enabled || !rsvp.showWishes || !theme?.supportedSections.includes('rsvp')) return null
  return { invitationId: found.invitationId }
}

const PUBLIC_COLUMNS = {
  id: wish.id,
  name: wish.name,
  message: wish.message,
  createdAt: wish.createdAt,
}

/**
 * Visible wishes count against the cap: spam the customer hid frees its place again, so a
 * flood cannot fill an invitation for good.
 */
async function countVisibleWishes(invitationId: string) {
  const [row] = await getDb()
    .select({ total: count() })
    .from(wish)
    .where(and(eq(wish.invitationId, invitationId), isNull(wish.hiddenAt)))
  return row?.total ?? 0
}

/**
 * Saves a wish. Personal link: the guest's one wish (name from the guest list), updated on
 * resend; a wish the customer hid stays hidden. General link: a new wish with the typed name.
 * Counting then inserting may pass the cap by one under concurrency; it only guards quotas.
 */
export async function submitWish(input: {
  slug: string
  guestKey: string | undefined
  name: string | undefined
  message: string
  /** The hidden honeypot field; people leave it empty. */
  honeypot?: string
  now: Date
}): Promise<PublicWish | null> {
  // A filled honeypot is a bot: answer like a success (null) so it learns nothing; store nothing.
  if (input.honeypot) return null
  const found = await findWishInvitation(input.slug, input.now)
  if (!found) throw new WishError('unavailable')
  const message = wishMessageSchema.parse(input.message)

  if (input.guestKey) {
    const guest = await findActiveGuestByKey({
      invitationId: found.invitationId,
      guestKey: input.guestKey,
    })
    if (!guest) throw new WishError('unavailable')
    const [existing] = await getDb()
      .select({ id: wish.id })
      .from(wish)
      .where(eq(wish.guestId, guest.id))
      .limit(1)
    if (!existing && (await countVisibleWishes(found.invitationId)) >= WISH_LIMITS.perInvitation) {
      throw new WishError('limit_reached')
    }
    const [saved] = await getDb()
      .insert(wish)
      .values({
        id: crypto.randomUUID(),
        invitationId: found.invitationId,
        guestId: guest.id,
        name: guest.name,
        message,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .onConflictDoUpdate({
        target: wish.guestId,
        // hidden_at is left alone: editing never brings back a wish the customer hid.
        set: { name: guest.name, message, updatedAt: input.now },
      })
      .returning(PUBLIC_COLUMNS)
    if (!saved) throw new Error('wish upsert returned no row')
    return saved
  }

  const name = wishNameSchema.parse(input.name ?? '')
  if ((await countVisibleWishes(found.invitationId)) >= WISH_LIMITS.perInvitation) {
    throw new WishError('limit_reached')
  }
  const [created] = await getDb()
    .insert(wish)
    .values({
      id: crypto.randomUUID(),
      invitationId: found.invitationId,
      name,
      message,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .returning(PUBLIC_COLUMNS)
  if (!created) throw new Error('wish insert returned no row')
  return created
}

/**
 * Visible wishes for the public page, newest first, one page at a time. `before` is the last
 * wish already shown (created time + id, so equal times are not skipped).
 */
export async function listPublicWishes(input: {
  slug: string
  now: Date
  before?: { createdAt: number; id: string }
}) {
  const found = await findWishInvitation(input.slug, input.now)
  if (!found) throw new WishError('unavailable')
  const before = input.before
  const rows = await getDb()
    .select(PUBLIC_COLUMNS)
    .from(wish)
    .where(
      and(
        eq(wish.invitationId, found.invitationId),
        isNull(wish.hiddenAt),
        before
          ? or(
              lt(wish.createdAt, new Date(before.createdAt)),
              and(eq(wish.createdAt, new Date(before.createdAt)), lt(wish.id, before.id)),
            )
          : undefined,
      ),
    )
    .orderBy(desc(wish.createdAt), desc(wish.id))
    .limit(WISH_LIMITS.pageSize + 1)
  return {
    wishes: rows.slice(0, WISH_LIMITS.pageSize),
    hasMore: rows.length > WISH_LIMITS.pageSize,
  }
}

/** Visible and hidden wishes of the customer's invitation, for the dashboard. */
export async function countOwnWishes(input: { ownerId: string }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const [row] = await getDb()
    .select({
      total: count(),
      hidden: count(wish.hiddenAt),
    })
    .from(wish)
    .where(eq(wish.invitationId, invitationId))
  const total = row?.total ?? 0
  const hidden = row?.hidden ?? 0
  return { visible: total - hidden, hidden }
}

/** The guest's own wish, to prefill the form on their personal page. */
export async function getGuestWish(guestId: string) {
  const [row] = await getDb()
    .select({ message: wish.message })
    .from(wish)
    .where(eq(wish.guestId, guestId))
    .limit(1)
  return row ?? null
}

// ---------------------------------------------------------------------------------------
// Customer
// ---------------------------------------------------------------------------------------

async function getOwnInvitationId(ownerId: string) {
  const [row] = await getDb()
    .select({ id: invitation.id })
    .from(invitation)
    .where(eq(invitation.ownerId, ownerId))
    .limit(1)
  if (!row) throw new WishError('not_found')
  return row.id
}

/** All wishes of the customer's invitation (hidden ones too), newest first. */
export async function listOwnWishes(input: { ownerId: string }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const wishes = await getDb()
    .select({
      ...PUBLIC_COLUMNS,
      fromPersonalLink: wish.guestId,
      hiddenAt: wish.hiddenAt,
    })
    .from(wish)
    .where(eq(wish.invitationId, invitationId))
    .orderBy(desc(wish.createdAt), desc(wish.id))
  // Whether it came from a personal link, not which guest: the name is already shown.
  return {
    wishes: wishes.map(({ fromPersonalLink, ...row }) => ({
      ...row,
      fromPersonalLink: fromPersonalLink !== null,
    })),
  }
}

/** Hide a wish from every guest, or show it again. Only the customer's own wishes. */
export async function setWishHidden(input: {
  ownerId: string
  wishId: string
  hidden: boolean
  now: Date
}) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  if (!input.hidden && (await countVisibleWishes(invitationId)) >= WISH_LIMITS.perInvitation) {
    // Showing a hidden wish again would pass the cap; an already visible one changes nothing.
    const [current] = await getDb()
      .select({ hiddenAt: wish.hiddenAt })
      .from(wish)
      .where(and(eq(wish.id, input.wishId), eq(wish.invitationId, invitationId)))
      .limit(1)
    if (current?.hiddenAt) throw new WishError('limit_reached')
  }
  const updated = await getDb()
    .update(wish)
    .set({ hiddenAt: input.hidden ? input.now : null })
    .where(and(eq(wish.id, input.wishId), eq(wish.invitationId, invitationId)))
    .returning({ id: wish.id })
  if (updated.length === 0) throw new WishError('not_found')
}
