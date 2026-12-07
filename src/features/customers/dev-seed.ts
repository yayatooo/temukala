// Local development only: an unfinished customer (account, but no password and no invitation),
// the state a failed onboarding leaves behind. Lets the admin try "resume onboarding" by
// onboarding this email again. Exposed only through the DEV-only /api/dev/seed route.
import { and, eq } from 'drizzle-orm'
import { account, user } from '@/features/auth/auth.table'
import { ROLES } from '@/features/auth/roles'
import { invitation } from '@/features/invitations/invitations.table'
import { auth } from '@/server/auth'
import { getDb } from '@/server/db'

export const DEV_UNFINISHED_CUSTOMER = {
  email: 'onboarding-tertunda@temukala.test',
  name: 'Onboarding Tertunda',
}

/** Recreates the unfinished state, also after it was resumed during manual testing. */
export async function seedDevUnfinishedCustomer() {
  const ctx = await auth.$context
  const { email, name } = DEV_UNFINISHED_CUSTOMER
  let customer = (await ctx.internalAdapter.findUserByEmail(email))?.user
  if (!customer) {
    customer = (await auth.api.createUser({ body: { email, name, role: ROLES.customer } })).user
  }
  await getDb().batch([
    getDb().delete(invitation).where(eq(invitation.ownerId, customer.id)),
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
