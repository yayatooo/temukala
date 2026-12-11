import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { auditLog } from '@/features/audit/audit.table'
import { findPasswordLinkEmail } from '@/features/auth/auth.service'
import { user } from '@/features/auth/auth.table'
import {
  createUser,
  onboard,
  SCRYPT_TEST_TIMEOUT_MS,
  setPassword,
  tokenFrom,
} from '@/features/auth/auth.test-helpers'
import { parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import {
  createInvitation,
  getPublicInvitationBySlug,
  publishInvitation,
} from '@/features/invitations/invitations.service'
import { invitation } from '@/features/invitations/invitations.table'
import { getSessionUser } from '@/server/auth-guard'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import {
  accessEndsOnFromDate,
  changeInvitationAccess,
  createAccessLink,
  createCustomerWithInvitation,
  getAdminOverview,
  getCustomer,
  listCustomers,
  renameCustomer,
  setCustomerSuspended,
} from './customers.service'

// Onboarding and access links run real scrypt (see SCRYPT_TEST_TIMEOUT_MS).
vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const NOW = new Date('2027-01-01T03:00:00Z')
const BEFORE_EVENT = NOW

async function adminActor() {
  const admin = await createUser(`admin-${crypto.randomUUID()}@example.com`, 'admin')
  return { type: 'user', userId: admin.id } as const
}

// D1 is shared by the tests in this file: every customer gets a unique email and slug.
let customerCount = 0

async function onboardCustomer(
  overrides: Partial<Parameters<typeof createCustomerWithInvitation>[0]> = {},
) {
  customerCount += 1
  return createCustomerWithInvitation({
    name: `Customer ${customerCount}`,
    email: `customer-${customerCount}@example.com`,
    slug: `undangan-${customerCount}`,
    themeId: 'classic',
    accessEndsOn: '',
    actor: await adminActor(),
    now: NOW,
    ...overrides,
  })
}

async function auditActions(targetId: string) {
  const entries = await getDb().select().from(auditLog).where(eq(auditLog.targetId, targetId))
  return entries.map((entry) => entry.action)
}

describe('onboarding (AC-01)', () => {
  it('creates the customer, a draft invitation with pilot access, and a working invite link', async () => {
    const created = await onboardCustomer({
      email: 'aditya@example.com',
      slug: 'aditya-onboarding',
      accessEndsOn: '2027-03-31',
    })

    const customer = await getCustomer({ customerId: created.customerId, now: NOW })
    expect(customer).toMatchObject({
      email: 'aditya@example.com',
      status: 'invited',
      invitation: { slug: 'aditya-onboarding', state: 'draft', accessEndsOn: '2027-03-31' },
    })
    // The customer can set a password with the link.
    await setPassword(tokenFrom(created.inviteLink.url), 'aditya@example.com')
    expect((await getCustomer({ customerId: created.customerId, now: NOW })).status).toBe('active')

    expect(await auditActions(created.customerId)).toEqual(
      expect.arrayContaining(['customer.created', 'auth.password_link.created']),
    )
    expect(await auditActions(created.invitationId)).toEqual(['invitation.created'])
  })

  it('refuses a taken email or slug without leaving a half-created customer', async () => {
    await onboardCustomer({ email: 'sudah-ada@example.com', slug: 'sudah-ada' })
    const customersBefore = (await listCustomers({ now: NOW })).customers.length

    await expect(onboardCustomer({ email: 'sudah-ada@example.com' })).rejects.toMatchObject({
      code: 'email_onboarded',
    })
    await expect(onboardCustomer({ slug: 'sudah-ada' })).rejects.toMatchObject({
      code: 'slug_taken',
    })
    await expect(onboardCustomer({ accessEndsOn: '2026-12-31' })).rejects.toMatchObject({
      code: 'access_date_past',
    })
    expect((await listCustomers({ now: NOW })).customers).toHaveLength(customersBefore)
  })

  it('allows one invitation per customer', async () => {
    const created = await onboardCustomer()
    await expect(
      createInvitation({
        ownerId: created.customerId,
        themeId: 'classic',
        actor: { type: 'system' },
        slug: 'undangan-kedua',
      }),
    ).rejects.toMatchObject({ code: 'owner_has_invitation' })
  })

  it('stores the access end as the end of that day in WIB', async () => {
    const created = await onboardCustomer({ accessEndsOn: '2027-03-31' })
    const [row] = await getDb()
      .select({ accessExpiresAt: invitation.accessExpiresAt })
      .from(invitation)
      .where(eq(invitation.id, created.invitationId))
    expect(row?.accessExpiresAt?.toISOString()).toBe('2027-03-31T17:00:00.000Z')
    expect(accessEndsOnFromDate(row?.accessExpiresAt ?? null)).toBe('2027-03-31')
  })
})

describe('managing customers', () => {
  it('finds customers by name, email or slug, treating % and _ literally', async () => {
    await onboardCustomer({ name: 'Rahmat Pencarian' })
    await onboardCustomer({ name: 'Sari_Dewi', email: 'sari@example.com', slug: 'budi-sari' })

    const names = async (search: string) =>
      (await listCustomers({ search, now: NOW })).customers.map((customer) => customer.name)
    expect(await names('PENCARIAN')).toEqual(['Rahmat Pencarian'])
    expect(await names('sari@')).toEqual(['Sari_Dewi'])
    expect(await names('budi-s')).toEqual(['Sari_Dewi'])
    expect(await names('_')).toEqual(['Sari_Dewi'])
    expect(await names('%')).toEqual([])
  })

  it('never lists or manages admin accounts', async () => {
    const admin = await createUser('admin-lain@example.com', 'admin')
    expect((await listCustomers({ now: NOW })).customers.map((c) => c.id)).not.toContain(admin.id)
    await expect(
      setCustomerSuspended({ customerId: admin.id, suspended: true, actor: await adminActor() }),
    ).rejects.toMatchObject({ code: 'not_found' })
    await expect(getCustomer({ customerId: admin.id, now: NOW })).rejects.toMatchObject({
      code: 'not_found',
    })
  })

  it('suspending a customer ends their sessions and hides their invitation; activating restores it', async () => {
    const { user: customer, headers } = await onboard('dewi@example.com')
    const { slug, id } = await createInvitation({
      ownerId: customer.id,
      themeId: 'classic',
      actor: { type: 'system' },
      content: withoutMediaReferences(parseStoredContent(structuredClone(sample))),
    })
    await publishInvitation({ invitationId: id, ownerId: customer.id, now: BEFORE_EVENT })
    const actor = await adminActor()

    await setCustomerSuspended({ customerId: customer.id, suspended: true, actor })
    expect(await getSessionUser(headers)).toBeNull()
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })
    await expect(
      createAccessLink({ customerId: customer.id, actor, now: NOW }),
    ).rejects.toMatchObject({
      code: 'suspended',
    })

    await setCustomerSuspended({ customerId: customer.id, suspended: false, actor })
    expect((await getPublicInvitationBySlug(slug, BEFORE_EVENT)).state).toBe('available')
    expect(await auditActions(customer.id)).toEqual(
      expect.arrayContaining(['customer.suspended', 'customer.activated']),
    )
  })

  it('the admin ends or clears pilot access by WIB day; guests follow it; each change is audited', async () => {
    const { user: customer } = await onboard('akses-admin@example.com')
    const { slug, id } = await createInvitation({
      ownerId: customer.id,
      themeId: 'classic',
      actor: { type: 'system' },
      content: withoutMediaReferences(parseStoredContent(structuredClone(sample))),
    })
    await publishInvitation({ invitationId: id, ownerId: customer.id, now: NOW })
    const actor = await adminActor()
    const change = (accessEndsOn: string) =>
      changeInvitationAccess({ invitationId: id, accessEndsOn, actor, now: NOW })

    // NOW is 1 Jan 2027, 10:00 WIB. Access through 1 Jan ends at 24:00 WIB (17:00 UTC).
    const endOfDay = new Date('2027-01-01T17:00:00.000Z')
    await change('2027-01-01')
    expect((await getPublicInvitationBySlug(slug, NOW)).state).toBe('available')
    expect(await getPublicInvitationBySlug(slug, endOfDay)).toEqual({ state: 'unavailable' })
    await expect(change('2026-12-31')).rejects.toMatchObject({ code: 'access_date_past' })
    await change('') // no end
    expect((await getPublicInvitationBySlug(slug, endOfDay)).state).toBe('available')

    const [row] = await getDb().select().from(invitation).where(eq(invitation.id, id))
    expect(row?.accessExpiresAt).toBeNull()
    const changes = (await auditActions(id)).filter(
      (action) => action === 'invitation.access_changed',
    )
    expect(changes).toHaveLength(2)
  })

  it('suspending a customer revokes their unused invite link, also after reactivation', async () => {
    const created = await onboardCustomer({ email: 'link-ditangguhkan@example.com' })
    const token = tokenFrom(created.inviteLink.url)
    expect(await findPasswordLinkEmail(token, NOW)).toBe('link-ditangguhkan@example.com')
    const actor = await adminActor()

    await setCustomerSuspended({ customerId: created.customerId, suspended: true, actor })
    expect(await findPasswordLinkEmail(token, NOW)).toBeNull()

    await setCustomerSuspended({ customerId: created.customerId, suspended: false, actor })
    expect(await findPasswordLinkEmail(token, NOW)).toBeNull()
  })

  it('gives an invite link before a password exists and a reset link after', async () => {
    const created = await onboardCustomer({ email: 'link-akses@example.com' })
    const actor = await adminActor()
    const first = await createAccessLink({ customerId: created.customerId, actor, now: NOW })
    expect(first.purpose).toBe('invite')

    await setPassword(tokenFrom(first.url), 'link-akses@example.com')
    const second = await createAccessLink({ customerId: created.customerId, actor, now: NOW })
    expect(second.purpose).toBe('reset')
  })

  it('renames a customer and audits it', async () => {
    const created = await onboardCustomer()
    await renameCustomer({
      customerId: created.customerId,
      name: 'Adit P.',
      actor: await adminActor(),
    })
    const [row] = await getDb().select().from(user).where(eq(user.id, created.customerId))
    expect(row?.name).toBe('Adit P.')
    expect(await auditActions(created.customerId)).toContain('customer.renamed')
  })

  it('counts customers and invitation states for the overview', async () => {
    const before = await getAdminOverview(NOW)
    await onboardCustomer()
    const after = await getAdminOverview(NOW)
    expect(after.customers.total - before.customers.total).toBe(1)
    expect(after.customers.invited - before.customers.invited).toBe(1)
    expect(after.invitations.draft - before.invitations.draft).toBe(1)
    expect(after.invitations.live).toBe(before.invitations.live)
    expect((after.themeUsage.classic ?? 0) - (before.themeUsage.classic ?? 0)).toBe(1)
  })
})
