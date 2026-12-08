// Guest RSVP without an account (M9). Server-only.
//
// Only a personal link can answer: the random key in it is the guest's credential (ADR 0015).
// Every refusal a guest could use to probe (unknown key, archived guest, another invitation,
// unavailable invitation, RSVP section off) answers the same `unavailable`.
import { eq } from 'drizzle-orm'
import { parseGuestKey } from '@/features/guests/guests.schema'
import { findActiveGuestByKey } from '@/features/guests/guests.service'
import { getPublicInvitationBySlug } from '@/features/invitations/invitations.service'
import { getDb } from '@/server/db'
import { findTheme } from '@/themes/registry'
import type { RsvpAnswer, RsvpAnswerInput, RsvpErrorCode } from './rsvp.schema'
import { rsvp } from './rsvp.table'

export class RsvpError extends Error {
  constructor(readonly code: RsvpErrorCode) {
    super(code)
  }
}

/** The part of a Workers Rate Limiting binding we use (lets tests pass a fake). */
export type RateLimiter = { limit: (options: { key: string }) => Promise<{ success: boolean }> }

/**
 * Flood protection before any database work (ADR: rate-limit public RSVP). Keyed by invitation
 * and guest, never by IP. Both limits are checked so a flood on one guest also counts for the
 * invitation. Approximate by design.
 */
export async function checkRsvpRateLimit(input: {
  slug: string
  guestKey: string
  limiters: { guest: RateLimiter; invitation: RateLimiter }
}) {
  const invitationOk = await input.limiters.invitation.limit({ key: `rsvp:${input.slug}` })
  if (!invitationOk.success) throw new RsvpError('rate_limited')
  // Malformed keys only count for the invitation: there is no guest to count them for.
  const publicId = parseGuestKey(input.guestKey)
  if (!publicId) return
  const guestOk = await input.limiters.guest.limit({ key: `rsvp:${input.slug}:${publicId}` })
  if (!guestOk.success) throw new RsvpError('rate_limited')
}

/**
 * The invitation and guest behind a personal link, if they may answer: the invitation is
 * available (single eligibility function), its published RSVP section is on and shown by its
 * theme, and the key belongs to an active guest of that invitation.
 */
async function findAnsweringGuest(input: { slug: string; guestKey: string; now: Date }) {
  const invitation = await getPublicInvitationBySlug(input.slug, input.now)
  if (invitation.state !== 'available') return null
  const theme = findTheme(invitation.themeId)
  if (!invitation.content.rsvp.enabled || !theme?.supportedSections.includes('rsvp')) return null
  const guest = await findActiveGuestByKey({
    invitationId: invitation.invitationId,
    guestKey: input.guestKey,
  })
  return guest ? { invitationId: invitation.invitationId, guest } : null
}

/**
 * Saves the guest's answer. One row per guest: answering again (or a retried request) updates
 * that row, so counts never double (AC-07, AC-09).
 */
export async function submitRsvp(input: {
  slug: string
  guestKey: string
  answer: RsvpAnswerInput
  now: Date
}): Promise<RsvpAnswer> {
  const found = await findAnsweringGuest(input)
  if (!found) throw new RsvpError('unavailable')
  const attendees = input.answer.attending ? input.answer.attendees : 0
  if (attendees > found.guest.maxAttendees) throw new RsvpError('too_many_attendees')

  const answer = { attending: input.answer.attending, attendees }
  await getDb()
    .insert(rsvp)
    .values({
      id: crypto.randomUUID(),
      invitationId: found.invitationId,
      guestId: found.guest.id,
      ...answer,
      respondedAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoUpdate({
      target: rsvp.guestId,
      set: { ...answer, updatedAt: input.now },
    })
  return answer
}

/** The guest's current answer, to show on their personal page (null = not answered). */
export async function getRsvpAnswer(guestId: string): Promise<RsvpAnswer | null> {
  const [row] = await getDb()
    .select({ attending: rsvp.attending, attendees: rsvp.attendees })
    .from(rsvp)
    .where(eq(rsvp.guestId, guestId))
    .limit(1)
  return row ?? null
}
