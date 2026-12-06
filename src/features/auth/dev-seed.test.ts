// Own file: starts from an empty database (D1 is isolated per test file).
import { expect, it } from 'vitest'
import { auth } from '@/server/auth'
import { requireAdmin, requireCustomer } from '@/server/auth-guard'
import { signIn } from './auth.test-helpers'
import { DEV_USERS, seedDevUsers } from './dev-seed'

it('creates sign-in-ready dev accounts and restores them on re-seed', async () => {
  await seedDevUsers()
  const [admin, customer] = DEV_USERS
  if (!admin || !customer) throw new Error('DEV_USERS must list an admin and a customer')

  const adminHeaders = await signIn(admin.email, admin.password)
  await expect(requireAdmin(adminHeaders)).resolves.toMatchObject({ email: admin.email })
  const customerHeaders = await signIn(customer.email, customer.password)
  const customerUser = await requireCustomer(customerHeaders)

  // A manual test suspended the customer; re-seeding must make the account usable again.
  await auth.api.banUser({ body: { userId: customerUser.id }, headers: adminHeaders })
  await seedDevUsers()
  await expect(
    requireCustomer(await signIn(customer.email, customer.password)),
  ).resolves.toBeDefined()
})
