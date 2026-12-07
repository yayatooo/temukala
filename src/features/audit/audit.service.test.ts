import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { bootstrapFirstAdmin, createPasswordLink } from '@/features/auth/auth.service'
import { user } from '@/features/auth/auth.table'
import { createUser, SYSTEM, tokenFrom } from '@/features/auth/auth.test-helpers'
import { createInvitation } from '@/features/invitations/invitations.service'
import { getDb } from '@/server/db'
import { AUDIT_ACTIONS } from './audit.schema'
import { auditInsert, listAuditEntries, recordAudit } from './audit.service'
import { auditLog } from './audit.table'

async function entriesFor(targetId: string) {
  return getDb().select().from(auditLog).where(eq(auditLog.targetId, targetId))
}

describe('recordAudit', () => {
  it('stores who did what to which record', async () => {
    await recordAudit({
      actor: { type: 'user', userId: 'admin-1' },
      action: AUDIT_ACTIONS.passwordLinkCreated,
      target: { type: 'user', id: 'customer-1' },
      metadata: { purpose: 'reset' },
    })

    const [entry] = await entriesFor('customer-1')
    expect(entry).toMatchObject({
      actorType: 'user',
      actorUserId: 'admin-1',
      action: 'auth.password_link.created',
      targetType: 'user',
      metadata: { purpose: 'reset' },
    })
    expect(entry?.createdAt).toBeInstanceOf(Date)
  })

  it('refuses metadata that could hold secrets or personal data, by key or by value', () => {
    const entryWith = (metadata: Record<string, string>) => () =>
      auditInsert({
        actor: SYSTEM,
        action: AUDIT_ACTIONS.passwordLinkCreated,
        target: { type: 'user', id: 'x' },
        metadata,
      })
    for (const key of ['token', 'inviteUrl', 'password', 'email', 'apiKey']) {
      expect(entryWith({ [key]: 'value' })).toThrow(/secrets or personal data/)
    }
    for (const value of [
      'budi@example.com',
      'https://temukala.craftbygrace.com/invite/abc',
      'Qm9vbV9hX3Rva2VuX3RoYXRfaXNfbG9uZ19lbm91Z2g',
    ]) {
      expect(entryWith({ note: value })).toThrow(/secrets or personal data/)
    }
    expect(entryWith({ purpose: 'reset', expiresAt: '2026-12-09T10:00:00.000Z' })).not.toThrow()
  })

  it('refuses a target id that looks like personal data', () => {
    expect(() =>
      auditInsert({
        actor: SYSTEM,
        action: AUDIT_ACTIONS.passwordLinkCreated,
        target: { type: 'user', id: 'budi@example.com' },
      }),
    ).toThrow(/record id/)
  })

  it('is append-only: the database rejects updates and deletes', async () => {
    await recordAudit({
      actor: SYSTEM,
      action: AUDIT_ACTIONS.firstAdminCreated,
      target: { type: 'user', id: 'immutable-1' },
    })

    await expect(
      env.DB.prepare("UPDATE audit_log SET action = 'x' WHERE target_id = 'immutable-1'").run(),
    ).rejects.toThrow(/append-only/)
    await expect(
      env.DB.prepare("DELETE FROM audit_log WHERE target_id = 'immutable-1'").run(),
    ).rejects.toThrow(/append-only/)
    expect(await entriesFor('immutable-1')).toHaveLength(1)
  })
})

describe('audited account actions (retro-fit of M1)', () => {
  it('records password link creation without the token or URL', async () => {
    const user = await createUser('audit-link@example.com')
    const admin = { type: 'user', userId: 'admin-42' } as const
    const { url } = await createPasswordLink({ userId: user.id, purpose: 'reset', actor: admin })

    const entries = await entriesFor(user.id)
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      actorType: 'user',
      actorUserId: 'admin-42',
      action: AUDIT_ACTIONS.passwordLinkCreated,
      metadata: { purpose: 'reset' },
    })
    const stored = JSON.stringify(entries)
    expect(stored).not.toContain(tokenFrom(url))
    expect(stored).not.toContain('audit-link@example.com')
  })

  it('records the first admin as created by the system', async () => {
    await bootstrapFirstAdmin({ email: 'audit-admin@example.com', name: 'Admin' })
    const [admin] = await getDb()
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, 'audit-admin@example.com'))
    if (!admin) throw new Error('first admin was not created')

    const actions = (await entriesFor(admin.id)).map((entry) => [entry.actorType, entry.action])
    expect(actions).toEqual(
      expect.arrayContaining([
        ['system', AUDIT_ACTIONS.firstAdminCreated],
        ['system', AUDIT_ACTIONS.passwordLinkCreated],
      ]),
    )
  })
})

describe('listAuditEntries (admin audit view)', () => {
  // D1 is shared by the tests in this file: every name, email and slug here is unique.
  async function customerWithHistory() {
    // Not an admin: another test in this file needs a database without admins. The search
    // treats every actor the same, whatever the role.
    const admin = await createUser('pelaku-penelusur@example.com')
    const rina = await createUser('rina-cari@example.com')
    await getDb().update(user).set({ name: 'Rina Pencarian' }).where(eq(user.id, rina.id))
    const { id: invitationId } = await createInvitation({
      ownerId: rina.id,
      themeId: 'classic',
      actor: SYSTEM,
      slug: 'undangan-rina-x',
    })
    const adminActor = { type: 'user', userId: admin.id } as const
    await recordAudit({
      actor: adminActor,
      action: AUDIT_ACTIONS.customerCreated,
      target: { type: 'user', id: rina.id },
    })
    await recordAudit({
      actor: { type: 'user', userId: rina.id },
      action: AUDIT_ACTIONS.invitationPublished,
      target: { type: 'invitation', id: invitationId },
    })
    const other = await createUser('orang-lain-audit@example.com')
    await recordAudit({
      actor: SYSTEM,
      action: AUDIT_ACTIONS.customerSuspended,
      target: { type: 'user', id: other.id },
    })
  }

  const actionsFor = async (input: Parameters<typeof listAuditEntries>[0]) =>
    (await listAuditEntries(input)).entries.map((entry) => entry.action).sort()

  // Shared history for the search tests, created once so each test stands alone in any order.
  beforeAll(customerWithHistory)

  it("finds every entry about a customer by name or email, including their invitation's", async () => {
    const aboutRina = ['customer.created', 'invitation.created', 'invitation.published']

    expect(await actionsFor({ page: 1, search: 'RINA pencarian' })).toEqual(aboutRina)
    expect(await actionsFor({ page: 1, search: 'rina-cari@' })).toEqual(aboutRina)
    // The slug only matches entries about the invitation itself.
    expect(await actionsFor({ page: 1, search: 'undangan-rina' })).toEqual([
      'invitation.created',
      'invitation.published',
    ])
    // Whoever acted is searchable too.
    expect(await actionsFor({ page: 1, search: 'pelaku-penelusur' })).toEqual(['customer.created'])
  })

  it('filters by action type, alone or with a search, and treats % literally', async () => {
    expect(
      await actionsFor({ page: 1, search: 'rina', action: AUDIT_ACTIONS.invitationPublished }),
    ).toEqual(['invitation.published'])
    const suspensions = await actionsFor({ page: 1, action: AUDIT_ACTIONS.customerSuspended })
    expect(new Set(suspensions)).toEqual(new Set(['customer.suspended']))
    expect(await actionsFor({ page: 1, search: '%' })).toEqual([])
  })

  it('pages search results 50 at a time, newest first', async () => {
    const target = await createUser('halaman-audit@example.com')
    for (let index = 0; index < 51; index++) {
      await recordAudit({
        actor: SYSTEM,
        action: AUDIT_ACTIONS.customerRenamed,
        target: { type: 'user', id: target.id },
        metadata: { urutan: index },
      })
    }
    const first = await listAuditEntries({ page: 1, search: 'halaman-audit' })
    const second = await listAuditEntries({ page: 2, search: 'halaman-audit' })

    expect(first.entries).toHaveLength(50)
    expect(first.hasMore).toBe(true)
    expect(second.entries).toHaveLength(1)
    expect(second.hasMore).toBe(false)
    // Newest first, even within the same millisecond (rowid breaks the tie).
    const order = [...first.entries, ...second.entries].map((entry) => entry.metadata?.urutan)
    expect(order).toEqual(Array.from({ length: 51 }, (_, index) => 50 - index))
  })
})
