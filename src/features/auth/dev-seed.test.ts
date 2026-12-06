// Own file: starts from an empty database (D1 is isolated per test file).
import { expect, it } from 'vitest'
import { auth } from '@/server/auth'
import { requireAdmin, requireCustomer } from '@/server/auth-guard'
import { DEV_USERS, devPasswordKey, seedDevUsers } from './dev-seed'

/** Signs a dev user in with the same key the seeder used (no extra scrypt runs). */
async function signIn(devUser: (typeof DEV_USERS)[number]) {
  const { headers } = await auth.api.signInEmail({
    body: { email: devUser.email, password: await devPasswordKey(devUser) },
    returnHeaders: true,
  })
  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')
  return new Headers({ cookie })
}

it('creates sign-in-ready dev accounts and restores them on re-seed', async () => {
  await seedDevUsers()
  const [admin, customer] = DEV_USERS
  if (!admin || !customer) throw new Error('DEV_USERS must list an admin and a customer')

  const adminHeaders = await signIn(admin)
  await expect(requireAdmin(adminHeaders)).resolves.toMatchObject({ email: admin.email })
  const customerHeaders = await signIn(customer)
  const customerUser = await requireCustomer(customerHeaders)

  // A manual test suspended the customer; re-seeding must make the account usable again.
  await auth.api.banUser({ body: { userId: customerUser.id }, headers: adminHeaders })
  await seedDevUsers()
  await expect(requireCustomer(await signIn(customer))).resolves.toBeDefined()
})
