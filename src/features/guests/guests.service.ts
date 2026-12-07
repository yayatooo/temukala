// Guest list of the customer's invitation (M8). Server-only.
//
// Every query is scoped to the signed-in customer's own invitation: a guest id from the browser
// only ever matches a row of that invitation, so another customer's guest is `not_found`.
// Guest changes are not audited on purpose: the audit log is for platform actions, and guest
// names are personal data we keep out of logs (PRD §10, privacy).
import { and, count, desc, eq, isNotNull, isNull } from 'drizzle-orm'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from '@/server/db'
import {
  GUEST_LIMITS,
  type GuestErrorCode,
  type GuestInput,
  guestInputSchema,
  PUBLIC_ID_ALPHABET,
  PUBLIC_ID_LENGTH,
  parseGuestKey,
} from './guests.schema'
import { guest } from './guests.table'

export class GuestError extends Error {
  constructor(readonly code: GuestErrorCode) {
    super(code)
  }
}

/** A new random link key. 32 letters, so `byte % 32` keeps every letter equally likely. */
export function newPublicId() {
  const bytes = crypto.getRandomValues(new Uint8Array(PUBLIC_ID_LENGTH))
  return Array.from(bytes, (byte) => PUBLIC_ID_ALPHABET[byte % PUBLIC_ID_ALPHABET.length]).join('')
}

/** The customer's (only) invitation; guests always belong to it. */
async function getOwnInvitationId(ownerId: string) {
  const [row] = await getDb()
    .select({ id: invitation.id })
    .from(invitation)
    .where(eq(invitation.ownerId, ownerId))
    .limit(1)
  if (!row) throw new GuestError('no_invitation')
  return row.id
}

/** "this guest of this customer's invitation" */
function ownGuest(invitationId: string, guestId: string) {
  return and(eq(guest.id, guestId), eq(guest.invitationId, invitationId))
}

const GUEST_COLUMNS = {
  id: guest.id,
  name: guest.name,
  group: guest.groupName,
  publicId: guest.publicId,
  archivedAt: guest.archivedAt,
  createdAt: guest.createdAt,
}

function toRow(input: GuestInput) {
  const { name, group } = guestInputSchema.parse(input)
  return { name, groupName: group || null }
}

/** All guests of the customer's invitation (at most GUEST_LIMITS.perInvitation), newest first. */
export async function listGuests(input: { ownerId: string }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const guests = await getDb()
    .select(GUEST_COLUMNS)
    .from(guest)
    .where(eq(guest.invitationId, invitationId))
    .orderBy(desc(guest.createdAt), desc(guest.id))
  return { guests }
}

/** Active (not archived) guests, for the dashboard summary. */
export async function countActiveGuests(input: { ownerId: string }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const [row] = await getDb()
    .select({ total: count() })
    .from(guest)
    .where(and(eq(guest.invitationId, invitationId), isNull(guest.archivedAt)))
  return row?.total ?? 0
}

export async function createGuest(input: { ownerId: string; guest: GuestInput }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const [stored] = await getDb()
    .select({ total: count() })
    .from(guest)
    .where(eq(guest.invitationId, invitationId))
  // Count, then insert: two adds at the same moment could pass the cap by one. The cap only
  // protects quotas, so that is acceptable (D1 has no interactive transactions).
  if ((stored?.total ?? 0) >= GUEST_LIMITS.perInvitation) throw new GuestError('limit_reached')
  // A clash of two random 50-bit keys in one invitation is not realistic; if it ever happens
  // the UNIQUE index refuses the insert and the customer simply tries again.
  const [created] = await getDb()
    .insert(guest)
    .values({
      id: crypto.randomUUID(),
      invitationId,
      publicId: newPublicId(),
      ...toRow(input.guest),
    })
    .returning(GUEST_COLUMNS)
  if (!created) throw new Error('guest insert returned no row')
  return created
}

export async function updateGuest(input: { ownerId: string; guestId: string; guest: GuestInput }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const [updated] = await getDb()
    .update(guest)
    .set(toRow(input.guest))
    .where(ownGuest(invitationId, input.guestId))
    .returning(GUEST_COLUMNS)
  if (!updated) throw new GuestError('not_found')
  return updated
}

/** Archive hides the guest and stops their link from personalizing; restore undoes it. */
export async function setGuestArchived(input: {
  ownerId: string
  guestId: string
  archived: boolean
  now: Date
}) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const [updated] = await getDb()
    .update(guest)
    .set({ archivedAt: input.archived ? input.now : null })
    .where(ownGuest(invitationId, input.guestId))
    .returning(GUEST_COLUMNS)
  if (!updated) throw new GuestError('not_found')
  return updated
}

/** A new link key: the old link stops showing the guest's name. */
export async function regenerateGuestLink(input: { ownerId: string; guestId: string }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const [updated] = await getDb()
    .update(guest)
    .set({ publicId: newPublicId() })
    .where(ownGuest(invitationId, input.guestId))
    .returning(GUEST_COLUMNS)
  if (!updated) throw new GuestError('not_found')
  return updated
}

/**
 * Permanent delete, only for archived guests (archive first, so a slip cannot remove a guest).
 * From M9 on, guests with an RSVP are refused here to keep the RSVP history.
 */
export async function deleteGuest(input: { ownerId: string; guestId: string }) {
  const invitationId = await getOwnInvitationId(input.ownerId)
  const deleted = await getDb()
    .delete(guest)
    .where(and(ownGuest(invitationId, input.guestId), isNotNull(guest.archivedAt)))
    .returning({ id: guest.id })
  if (deleted.length > 0) return
  const [exists] = await getDb()
    .select({ id: guest.id })
    .from(guest)
    .where(ownGuest(invitationId, input.guestId))
    .limit(1)
  throw new GuestError(exists ? 'not_archived' : 'not_found')
}

/**
 * The guest a personal link points to, for the public page (called only after the invitation
 * passed the eligibility function). Unknown, malformed, archived, and other invitations' keys
 * all return null, so the page shows the general invitation and reveals nothing.
 */
export async function findGuestForPublicLink(input: { invitationId: string; guestKey: string }) {
  const publicId = parseGuestKey(input.guestKey)
  if (!publicId) return null
  const [row] = await getDb()
    .select({ name: guest.name })
    .from(guest)
    .where(
      and(
        eq(guest.invitationId, input.invitationId),
        eq(guest.publicId, publicId),
        isNull(guest.archivedAt),
      ),
    )
    .limit(1)
  return row ? { displayName: row.name } : null
}
