import { describe, expect, it, vi } from 'vitest'
import { createUser, SCRYPT_TEST_TIMEOUT_MS } from '@/features/auth/auth.test-helpers'
import { createCustomerSchema } from './customers.schema'
import { createCustomerWithInvitation } from './customers.service'

// Deterministic version of one double-submit interleaving: request B has classified the email,
// then request A finishes completely before B checks the slug. The mocked slug check runs A
// at exactly that moment.
const concurrentRequest = vi.hoisted(() => ({ run: null as null | (() => Promise<unknown>) }))

vi.mock('@/features/invitations/invitations.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/invitations/invitations.service')>()
  return {
    ...actual,
    isSlugTaken: async (slug: string) => {
      const run = concurrentRequest.run
      concurrentRequest.run = null
      if (run) await run()
      return actual.isSlugTaken(slug)
    },
  }
})

vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const NOW = new Date('2027-01-01T03:00:00Z')

async function submit(email: string, slug: string) {
  const admin = await createUser(`admin-${crypto.randomUUID()}@example.com`, 'admin')
  const input = createCustomerSchema.parse({
    name: 'Calon Customer',
    email,
    slug,
    themeId: 'classic',
    accessEndsOn: '',
  })
  return createCustomerWithInvitation({
    ...input,
    actor: { type: 'user', userId: admin.id },
    now: NOW,
  })
}

describe('a concurrent submit finishes between classification and the slug check', () => {
  it('the later submit hears "already onboarded", not "slug taken"', async () => {
    concurrentRequest.run = () => submit('jendela@example.com', 'jendela')

    await expect(submit('jendela@example.com', 'jendela')).rejects.toMatchObject({
      code: 'email_onboarded',
    })
  })

  it('a slug taken by someone else is still "slug taken"', async () => {
    concurrentRequest.run = () => submit('orang-lain@example.com', 'rebutan-jendela')

    await expect(submit('saya@example.com', 'rebutan-jendela')).rejects.toMatchObject({
      code: 'slug_taken',
    })
  })
})
