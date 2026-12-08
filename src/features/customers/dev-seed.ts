// Local development only: an unfinished customer (account, but no password and no invitation),
// the state a failed onboarding leaves behind. Lets the admin try "resume onboarding" by
// onboarding this email again. Exposed only through the DEV-only /api/dev/seed route.
import { and, eq, inArray } from 'drizzle-orm'
import { account, session, user, verification } from '@/features/auth/auth.table'
import { ROLES } from '@/features/auth/roles'
import { guest } from '@/features/guests/guests.table'
import { invitation } from '@/features/invitations/invitations.table'
import { rsvp } from '@/features/rsvp/rsvp.table'
import { wish } from '@/features/wishes/wishes.table'
import { auth } from '@/server/auth'
import { getDb } from '@/server/db'

export const DEV_UNFINISHED_CUSTOMER = {
  email: 'onboarding-tertunda@temukala.test',
  name: 'Onboarding Tertunda',
}

/** Recreates the unfinished state, also after it was resumed during manual testing. */
export async function seedDevUnfinishedCustomer() {
  const { email, name } = DEV_UNFINISHED_CUSTOMER
  const [existing] = await getDb()
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, email))
    .limit(1)
  if (existing && existing.role !== ROLES.customer) {
    throw new Error(`${email} is not a customer account`)
  }
  const customer =
    existing ?? (await auth.api.createUser({ body: { email, name, role: ROLES.customer } })).user
  const ownInvitations = getDb()
    .select({ id: invitation.id })
    .from(invitation)
    .where(eq(invitation.ownerId, customer.id))
  await getDb().batch([
    // Guests block deleting their invitation (FK RESTRICT), e.g. after testing a resumed onboarding.
    getDb().delete(wish).where(inArray(wish.invitationId, ownInvitations)),
    getDb().delete(rsvp).where(inArray(rsvp.invitationId, ownInvitations)),
    getDb().delete(guest).where(inArray(guest.invitationId, ownInvitations)),
    getDb().delete(invitation).where(eq(invitation.ownerId, customer.id)),
    // Earlier activation links and sessions must not work on the reset state.
    getDb().delete(verification).where(eq(verification.value, customer.id)),
    getDb().delete(session).where(eq(session.userId, customer.id)),
    getDb()
      .delete(account)
      .where(and(eq(account.userId, customer.id), eq(account.providerId, 'credential'))),
    getDb()
      .update(user)
      .set({ name, banned: false, banReason: null, banExpires: null })
      .where(eq(user.id, customer.id)),
  ])
  return { email, expected: 'Tambah customer dengan email ini → onboarding dilanjutkan' }
}
