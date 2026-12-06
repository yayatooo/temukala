// Own file: starts from an empty database (D1 is isolated per test file).
import { expect, it, vi } from 'vitest'
import { auth } from '@/server/auth'
import { requireAdmin, requireCustomer } from '@/server/auth-guard'
import { SCRYPT_TEST_TIMEOUT_MS, signInWithKey } from './auth.test-helpers'
import { DEV_USERS, devPasswordKey, seedDevUsers } from './dev-seed'

// Runs real scrypt (see SCRYPT_TEST_TIMEOUT_MS).
vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const signIn = async (devUser: (typeof DEV_USERS)[number]) =>
  signInWithKey(devUser.email, await devPasswordKey(devUser))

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
