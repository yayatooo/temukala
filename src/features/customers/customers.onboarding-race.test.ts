import { eq, sql } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { user } from '@/features/auth/auth.table'
import { createUser, SCRYPT_TEST_TIMEOUT_MS } from '@/features/auth/auth.test-helpers'
import { createInvitation } from '@/features/invitations/invitations.service'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from '@/server/db'
import { createCustomerWithInvitation } from './customers.service'

// Simulates a slug taken between the pre-check and the insert (e.g. two admins racing): the
// pre-check always says "free", so the insert itself fails after the account step.
vi.mock('@/features/invitations/invitations.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/invitations/invitations.service')>()
  return { ...actual, isSlugTaken: async () => false }
})

vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const NOW = new Date('2027-01-01T03:00:00Z')

// D1 is shared by the tests in this file: unique emails and slugs per test.
async function setUp(name: string) {
  const other = await createUser(`pemilik-${name}@example.com`)
  await createInvitation({
    ownerId: other.id,
    themeId: 'classic',
    actor: { type: 'system' },
    slug: `rebutan-${name}`,
  })
  const admin = await createUser(`admin-${name}@example.com`, 'admin')
  const email = `calon-${name}@example.com`
  const onboard = (slug: string) =>
    createCustomerWithInvitation({
      name: 'Calon Customer',
      email,
      slug,
      themeId: 'classic',
      accessEndsOn: '',
      actor: { type: 'user', userId: admin.id },
      now: NOW,
    })
  const accounts = () => getDb().select().from(user).where(eq(user.email, email))
  return { onboard, accounts, takenSlug: `rebutan-${name}` }
}

/** Makes every DELETE on `user` fail, like a database outage during the clean-up. */
async function withUserDeletesFailing(run: () => Promise<void>) {
  await getDb().run(
    sql`CREATE TRIGGER block_user_delete BEFORE DELETE ON "user" BEGIN SELECT RAISE(ABORT, 'simulated outage'); END`,
  )
  try {
    await run()
  } finally {
    await getDb().run(sql`DROP TRIGGER block_user_delete`)
  }
}

describe('onboarding when the insert fails after the account step', () => {
  it('T10: removes the account it created; the email can be onboarded again', async () => {
    const { onboard, accounts, takenSlug } = await setUp('t10')

    await expect(onboard(takenSlug)).rejects.toMatchObject({ code: 'slug_taken' })
    expect(await accounts()).toHaveLength(0)
    await expect(onboard('slug-t10')).resolves.toMatchObject({ resumed: false })
  })

  it('T9: if the clean-up fails too, the original error wins and a retry resumes', async () => {
    const { onboard, accounts, takenSlug } = await setUp('t9')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await withUserDeletesFailing(async () => {
      await expect(onboard(takenSlug)).rejects.toMatchObject({ code: 'slug_taken' })
    })
    const [orphan] = await accounts()
    expect(orphan).toBeDefined()

    const retry = await onboard('slug-t9')
    expect(retry).toMatchObject({ resumed: true, customerId: orphan?.id })
    expect(await accounts()).toHaveLength(1)
  })

  it('T13: a failed resume never removes the unfinished account', async () => {
    const { onboard, accounts, takenSlug } = await setUp('t13')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await withUserDeletesFailing(async () => {
      await expect(onboard(takenSlug)).rejects.toMatchObject({ code: 'slug_taken' })
    })
    const [orphan] = await accounts()

    // Resume path, clean-up allowed again: it must still keep the account.
    await expect(onboard(takenSlug)).rejects.toMatchObject({ code: 'slug_taken' })
    expect(await accounts()).toEqual([orphan])
    const invitations = await getDb()
      .select()
      .from(invitation)
      .where(eq(invitation.ownerId, orphan?.id ?? ''))
    expect(invitations).toHaveLength(0)
  })
})
