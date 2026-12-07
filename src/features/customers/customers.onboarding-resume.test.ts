import { and, eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { auditLog } from '@/features/audit/audit.table'
import { user } from '@/features/auth/auth.table'
import { createUser, onboard, SCRYPT_TEST_TIMEOUT_MS } from '@/features/auth/auth.test-helpers'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from '@/server/db'
import { isForeignKeyViolation } from '@/server/db-errors'
import { createCustomerSchema } from './customers.schema'
import { createCustomerWithInvitation } from './customers.service'
import { DEV_UNFINISHED_CUSTOMER, seedDevUnfinishedCustomer } from './dev-seed'

// Onboarding resumes a customer whose onboarding stopped halfway (ADR: onboarding resumes
// unfinished customers). An unfinished customer is created exactly like step one of
// onboarding leaves it: a customer account without password or invitation.
vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const NOW = new Date('2027-01-01T03:00:00Z')

// D1 is shared by the tests in this file: unique emails and slugs per test.
async function adminActor() {
  const admin = await createUser(`admin-${crypto.randomUUID()}@example.com`, 'admin')
  return { type: 'user', userId: admin.id } as const
}

async function startOnboarding(fields: { name?: string; email: string; slug: string }) {
  // Through the form schema, so the email is normalised exactly like a real request.
  const input = createCustomerSchema.parse({
    name: fields.name ?? 'Calon Customer',
    email: fields.email,
    slug: fields.slug,
    themeId: 'classic',
    accessEndsOn: '',
  })
  return createCustomerWithInvitation({ ...input, actor: await adminActor(), now: NOW })
}

async function accountsWithEmail(email: string) {
  return getDb().select().from(user).where(eq(user.email, email))
}

async function invitationsOf(ownerId: string) {
  return getDb().select().from(invitation).where(eq(invitation.ownerId, ownerId))
}

async function onboardingAudits(userId: string) {
  return getDb()
    .select()
    .from(auditLog)
    .where(and(eq(auditLog.targetId, userId), eq(auditLog.action, 'customer.created')))
}

async function totalWrites() {
  const [invitations, audits] = await Promise.all([
    getDb().select().from(invitation),
    getDb().select().from(auditLog),
  ])
  return { invitations: invitations.length, audits: audits.length }
}

// The admin always gets a clear message for a lost race, never a server error.
const FRIENDLY_RACE_CODES = ['onboarding_in_progress', 'email_onboarded']

describe('onboarding a new customer', () => {
  it('T1: creates account, invitation, audit (resumed: false) and a link', async () => {
    const result = await startOnboarding({ email: 'baru@example.com', slug: 'baru-t1' })

    expect(result.resumed).toBe(false)
    expect(result.inviteLink.url).toContain('/invite/')
    expect(await accountsWithEmail('baru@example.com')).toHaveLength(1)
    expect(await invitationsOf(result.customerId)).toHaveLength(1)
    const audits = await onboardingAudits(result.customerId)
    expect(audits.map((entry) => entry.metadata)).toEqual([{ resumed: false }])
  })
})

describe('resuming an unfinished customer', () => {
  it('T2: continues with the same account instead of failing', async () => {
    const unfinished = await createUser('tertunda@example.com')

    const result = await startOnboarding({ email: 'tertunda@example.com', slug: 'tertunda-t2' })

    expect(result).toMatchObject({ resumed: true, customerId: unfinished.id })
    expect(await accountsWithEmail('tertunda@example.com')).toHaveLength(1)
    expect(await invitationsOf(unfinished.id)).toHaveLength(1)
    const audits = await onboardingAudits(unfinished.id)
    expect(audits.map((entry) => entry.metadata)).toEqual([{ resumed: true }])
  })

  it('T3: stores the latest form input (name, slug)', async () => {
    const unfinished = await createUser('input-baru@example.com')

    await startOnboarding({
      name: 'Nama Terbaru',
      email: 'input-baru@example.com',
      slug: 'slug-t3',
    })

    const [account] = await accountsWithEmail('input-baru@example.com')
    expect(account?.name).toBe('Nama Terbaru')
    expect((await invitationsOf(unfinished.id)).map((row) => row.slug)).toEqual(['slug-t3'])
  })

  it('T4: matches the email regardless of case and spaces', async () => {
    const unfinished = await createUser('kapital@example.com')

    const result = await startOnboarding({ email: '  KAPITAL@Example.com ', slug: 'kapital-t4' })

    expect(result).toMatchObject({ resumed: true, customerId: unfinished.id })
  })
})

describe('emails that cannot be onboarded (nothing is written)', () => {
  it('T5: a customer who already has an invitation', async () => {
    await startOnboarding({ email: 'lengkap@example.com', slug: 'lengkap-t5' })
    const before = await totalWrites()

    await expect(
      startOnboarding({ email: 'lengkap@example.com', slug: 'lengkap-lagi-t5' }),
    ).rejects.toMatchObject({ code: 'email_onboarded' })
    expect(await totalWrites()).toEqual(before)
  })

  it('T6: an admin account', async () => {
    await createUser('admin-t6@example.com', 'admin')
    const before = await totalWrites()

    await expect(
      startOnboarding({ email: 'admin-t6@example.com', slug: 'admin-t6' }),
    ).rejects.toMatchObject({ code: 'email_admin' })
    expect(await totalWrites()).toEqual(before)
  })

  it('T7: a suspended unfinished customer stays suspended', async () => {
    const unfinished = await createUser('diban@example.com')
    await getDb().update(user).set({ banned: true }).where(eq(user.id, unfinished.id))
    const before = await totalWrites()

    await expect(
      startOnboarding({ email: 'diban@example.com', slug: 'diban-t7' }),
    ).rejects.toMatchObject({ code: 'email_banned' })
    expect(await totalWrites()).toEqual(before)
    const [account] = await accountsWithEmail('diban@example.com')
    expect(account?.banned).toBe(true)
  })

  it('T8: a customer with a password but no invitation', async () => {
    await onboard('aktif-tanpa-undangan@example.com')
    const before = await totalWrites()

    await expect(
      startOnboarding({ email: 'aktif-tanpa-undangan@example.com', slug: 'aktif-t8' }),
    ).rejects.toMatchObject({ code: 'email_activated' })
    expect(await totalWrites()).toEqual(before)
  })
})

describe('double submit (invariants hold whatever the interleaving)', () => {
  it('T11: on an unfinished customer: one success, one clear message, one invitation', async () => {
    const unfinished = await createUser('dobel-tertunda@example.com')
    const submit = () =>
      startOnboarding({ email: 'dobel-tertunda@example.com', slug: 'dobel-tertunda' })

    const results = await Promise.allSettled([submit(), submit()])

    const succeeded = results.filter((result) => result.status === 'fulfilled')
    const failed = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason] : [],
    )
    expect(succeeded).toHaveLength(1)
    expect(failed).toHaveLength(1)
    expect(FRIENDLY_RACE_CODES).toContain(failed[0]?.code)
    expect(await accountsWithEmail('dobel-tertunda@example.com')).toHaveLength(1)
    expect(await invitationsOf(unfinished.id)).toHaveLength(1)
    expect(await onboardingAudits(unfinished.id)).toHaveLength(1)
  })

  it('T12: on a new email: one account, one invitation, the winner is never removed', async () => {
    // A losing request may try to clean up and be refused by the foreign key; that is logged.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const submit = () => startOnboarding({ email: 'dobel-baru@example.com', slug: 'dobel-baru' })

    const results = await Promise.allSettled([submit(), submit()])

    const failed = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason] : [],
    )
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(FRIENDLY_RACE_CODES).toContain(failed[0]?.code)
    const accounts = await accountsWithEmail('dobel-baru@example.com')
    expect(accounts).toHaveLength(1)
    expect(await invitationsOf(accounts[0]?.id ?? '')).toHaveLength(1)
  })
})

describe('dev seed', () => {
  it('leaves an unfinished customer that onboarding resumes, and restores it when run again', async () => {
    const email = DEV_UNFINISHED_CUSTOMER.email
    await seedDevUnfinishedCustomer()
    await expect(startOnboarding({ email, slug: 'seed-tertunda' })).resolves.toMatchObject({
      resumed: true,
    })

    await seedDevUnfinishedCustomer()
    await expect(startOnboarding({ email, slug: 'seed-tertunda' })).resolves.toMatchObject({
      resumed: true,
    })
  })
})

describe('repeated submits and the safety net behind races', () => {
  it('T11b: a repeat after the first submit finished hears "already onboarded"', async () => {
    await startOnboarding({ email: 'berulang@example.com', slug: 'berulang' })

    await expect(
      startOnboarding({ email: 'berulang@example.com', slug: 'berulang' }),
    ).rejects.toMatchObject({ code: 'email_onboarded' })
  })

  it('T15: an account that owns an invitation can never be deleted (protects a race winner)', async () => {
    // A losing request may try to remove an account a concurrent request just resumed;
    // ON DELETE RESTRICT on invitation.owner_id must refuse it.
    const { customerId } = await startOnboarding({
      email: 'pemenang@example.com',
      slug: 'pemenang',
    })

    const refusal = await getDb()
      .delete(user)
      .where(eq(user.id, customerId))
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(isForeignKeyViolation(refusal)).toBe(true)
    expect(await accountsWithEmail('pemenang@example.com')).toHaveLength(1)
  })
})
