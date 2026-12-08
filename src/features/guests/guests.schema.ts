// Guest rules shared by the server and the guest list UI (M8).
import { z } from 'zod'
import { normalizeSlug } from '@/features/invitations/invitations.schema'
import { maxAttendeesSchema, rsvpStatusSchema } from '@/features/rsvp/rsvp.schema'
import { SHARE_MESSAGE_MAX_LENGTH } from './share-message'

export const GUEST_LIMITS = {
  nameMax: 100,
  groupMax: 50,
  /** Guests stored per invitation, archived ones included (Workers Free quotas). */
  perInvitation: 1000,
} as const

/**
 * The guest's link key. 10 characters from a 32-letter alphabet (50 random bits): it cannot be
 * guessed, and from M9 on it is what lets a guest answer the RSVP. No i, l, o, u (easy to misread).
 */
export const PUBLIC_ID_LENGTH = 10
export const PUBLIC_ID_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz'
const PUBLIC_ID_PATTERN = /^[0-9a-hjkmnp-tv-z]{10}$/

/** The readable part of the link; long names are cut so links stay shareable. */
const NAME_PART_MAX = 40

/** `budi-santoso-k7fq2xp9m3` for "Budi Santoso"; just the key when the name has no letters. */
export function buildGuestKey(name: string, publicId: string) {
  const namePart = normalizeSlug(name).slice(0, NAME_PART_MAX).replace(/-+$/, '')
  return namePart ? `${namePart}-${publicId}` : publicId
}

/**
 * The public id inside a link key, or null. Only the last part counts: the name before it is
 * decoration, so renaming a guest (or editing the name in the URL) changes nothing.
 */
export function parseGuestKey(guestKey: string) {
  const publicId = guestKey.slice(guestKey.lastIndexOf('-') + 1).toLowerCase()
  return PUBLIC_ID_PATTERN.test(publicId) ? publicId : null
}

const guestNameSchema = z
  .string()
  .trim()
  .min(1, 'Isi nama tamu terlebih dahulu.')
  .max(GUEST_LIMITS.nameMax, `Nama tamu maksimal ${GUEST_LIMITS.nameMax} karakter.`)

const groupNameSchema = z
  .string()
  .trim()
  .max(GUEST_LIMITS.groupMax, `Nama grup maksimal ${GUEST_LIMITS.groupMax} karakter.`)

/** What the customer fills in. An empty group means "no group". */
export const guestInputSchema = z.object({
  name: guestNameSchema,
  group: groupNameSchema,
  /** How many people this guest may confirm in the RSVP (M9). */
  maxAttendees: maxAttendeesSchema,
})
export type GuestInput = z.input<typeof guestInputSchema>

/** Refusals the guest list can show (see guests.service.ts). */
export type GuestErrorCode =
  | 'no_invitation'
  | 'not_found'
  | 'limit_reached'
  | 'not_archived'
  /** The guest answered the RSVP or sent a wish: deleting would lose that history (CUS-05). */
  | 'has_responses'
  /** The new "Jumlah orang maksimal" is below the people the guest already confirmed. */
  | 'below_rsvp'

export const guestIdSchema = z.object({ guestId: z.string().min(1).max(100) })

export const updateGuestSchema = guestInputSchema.extend(guestIdSchema.shape)

export const setGuestArchivedSchema = guestIdSchema.extend({ archived: z.boolean() })

/** `/dashboard/guests` search params: the list is filtered in the browser. */
export const guestListSearchSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  group: z.string().max(GUEST_LIMITS.groupMax).optional().catch(undefined),
  view: z.enum(['active', 'archived']).optional().catch(undefined),
  rsvp: rsvpStatusSchema.optional().catch(undefined),
})
export type GuestListSearch = z.infer<typeof guestListSearchSchema>

/** The text of the customer's share message (M8a). */
export const shareMessageTextSchema = z
  .string()
  .trim()
  .min(1, 'Tulis pesan terlebih dahulu, atau pilih template.')
  .max(SHARE_MESSAGE_MAX_LENGTH, `Pesan maksimal ${SHARE_MESSAGE_MAX_LENGTH} karakter.`)

/** Saving the message; null goes back to the default template. */
export const shareMessageSchema = z.object({ message: shareMessageTextSchema.nullable() })
