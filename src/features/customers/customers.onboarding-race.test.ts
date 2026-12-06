import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { user } from '@/features/auth/auth.table'
import { createUser, SCRYPT_TEST_TIMEOUT_MS } from '@/features/auth/auth.test-helpers'
import { createInvitation } from '@/features/invitations/invitations.service'
import { getDb } from '@/server/db'
import { createCustomerWithInvitation } from './customers.service'

// Simulates two admins racing for the same slug: the pre-check says "free", but another
// invitation already holds the slug, so the insert fails after the account was created.
vi.mock('@/features/invitations/invitations.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/invitations/invitations.service')>()
  return { ...actual, isSlugTaken: async () => false }
})

vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const NOW = new Date('2027-01-01T03:00:00Z')

describe('onboarding when the slug is taken in the meantime', () => {
  it('removes the new account, answers slug_taken, and the email can be onboarded again', async () => {
    const other = await createUser('pemilik-lain@example.com')
    await createInvitation({
      ownerId: other.id,
      themeId: 'classic',
      actor: { type: 'system' },
      slug: 'rebutan',
    })
    const admin = await createUser('admin-balapan@example.com', 'admin')
    const onboard = (slug: string) =>
      createCustomerWithInvitation({
        name: 'Calon Customer',
        email: 'calon@example.com',
        slug,
        themeId: 'classic',
        accessEndsOn: '',
        actor: { type: 'user', userId: admin.id },
        now: NOW,
      })

    await expect(onboard('rebutan')).rejects.toMatchObject({ code: 'slug_taken' })
    const leftovers = await getDb().select().from(user).where(eq(user.email, 'calon@example.com'))
    expect(leftovers).toHaveLength(0)

    await expect(onboard('slug-bebas')).resolves.toMatchObject({ customerId: expect.any(String) })
  })
})
