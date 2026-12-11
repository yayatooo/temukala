import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { auditLog } from '@/features/audit/audit.table'
import { user } from '@/features/auth/auth.table'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import {
  createEmptyContent,
  type InvitationContent,
  parseStoredContent,
} from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import {
  createInvitation,
  findAvailableSlug,
  getPublicAvailability,
  getPublicInvitationBySlug,
  publishInvitation,
  suggestSlugBase,
  unpublishInvitation,
} from './invitations.service'
import { invitation } from './invitations.table'

// No media references: publish checks them, and the fixture's media ids exist in no database.
const sampleContent = (): InvitationContent =>
  withoutMediaReferences(parseStoredContent(structuredClone(sample)))
// Sample events: 14 Feb 2027 (WIB). Default 7-day link expiry ends 22 Feb 00:00 WIB.
const BEFORE_EVENT = new Date('2027-01-01T00:00:00Z')
const LINK_END = new Date('2027-02-21T17:00:00.000Z')

describe('getPublicAvailability (the single eligibility function)', () => {
  type Input = Parameters<typeof getPublicAvailability>[0]
  const published: Input['invitation'] = {
    status: 'published',
    publishedContent: sampleContent(),
    suspendedAt: null,
    accessExpiresAt: null,
    linkExpiryDays: 7,
  }
  const activeOwner: Input['owner'] = { banned: false, banExpires: null }
  const check = (
    overrides: Partial<Input['invitation']>,
    owner: Input['owner'] = activeOwner,
    now = BEFORE_EVENT,
  ) => getPublicAvailability({ invitation: { ...published, ...overrides }, owner, now })

  it('allows a published invitation of an active owner within its dates', () => {
    expect(check({})).toEqual({ available: true })
  })

  it.each([
    ['a draft', { status: 'draft' as const }, 'not_published'],
    ['a draft that was never published', { publishedContent: null }, 'not_published'],
    ['a suspended invitation', { suspendedAt: new Date('2026-12-01') }, 'suspended'],
    ['ended pilot access', { accessExpiresAt: new Date('2026-12-31T00:00:00Z') }, 'access_ended'],
  ])('refuses %s', (_label, overrides, reason) => {
    expect(check(overrides)).toEqual({ available: false, reason })
  })

  it('refuses invitations of a suspended owner, but not after a temporary ban ends', () => {
    expect(check({}, { banned: true, banExpires: null })).toEqual({
      available: false,
      reason: 'owner_suspended',
    })
    expect(check({}, { banned: true, banExpires: new Date('2026-12-15') })).toEqual({
      available: true,
    })
  })

  it('ends the link exactly when the chosen expiry passes', () => {
    expect(check({}, activeOwner, new Date(LINK_END.getTime() - 1))).toEqual({ available: true })
    expect(check({}, activeOwner, LINK_END)).toEqual({ available: false, reason: 'link_ended' })
    // 2 days instead of 7 ends five days earlier.
    expect(check({ linkExpiryDays: 2 }, activeOwner, new Date('2027-02-16T17:00:00.000Z'))).toEqual(
      {
        available: false,
        reason: 'link_ended',
      },
    )
  })
})

describe('slugs', () => {
  it('suggests a readable slug from the nicknames', () => {
    expect(suggestSlugBase(sampleContent())).toBe('anin-adit')
    expect(suggestSlugBase(createEmptyContent())).toBe('undangan')
  })

  it('adds a numeric suffix when a slug is taken and rejects reserved or invalid slugs', async () => {
    const owner = await createUser('slug-owner@example.com')
    await createInvitation({
      ownerId: owner.id,
      themeId: 'classic',
      actor: SYSTEM,
      slug: 'budi-sari',
    })
    expect(await findAvailableSlug('budi-sari')).toBe('budi-sari-2')

    // Another customer (each customer has one invitation).
    const other = await createUser('slug-owner-2@example.com')
    for (const [slug, code] of [
      ['admin', 'slug_invalid'],
      ['Budi Sari', 'slug_invalid'],
      ['budi-sari', 'slug_taken'],
    ] as const) {
      await expect(
        createInvitation({ ownerId: other.id, themeId: 'classic', actor: SYSTEM, slug }),
      ).rejects.toMatchObject({ code })
    }
  })
})

async function ownedInvitation(email: string, content = sampleContent()) {
  const owner = await createUser(email)
  const created = await createInvitation({
    ownerId: owner.id,
    themeId: 'classic',
    actor: SYSTEM,
    content,
  })
  return { owner, ...created }
}

describe('publish and public visibility', () => {
  it('refuses incomplete content and lists what is missing', async () => {
    const { owner, id } = await ownedInvitation('incomplete@example.com', createEmptyContent())
    await expect(
      publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT }),
    ).rejects.toMatchObject({ code: 'not_publishable', issues: expect.arrayContaining(['events']) })
  })

  it('shows the published snapshot only; later draft edits stay private until republished', async () => {
    const { owner, id, slug } = await ownedInvitation('snapshot@example.com')
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })

    await publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT })
    const draft = sampleContent()
    draft.closing.message = 'Draf rahasia yang belum diterbitkan'
    await getDb().update(invitation).set({ draftContent: draft }).where(eq(invitation.id, id))

    const visible = await getPublicInvitationBySlug(slug, BEFORE_EVENT)
    expect(visible.state).toBe('available')
    expect(JSON.stringify(visible)).not.toContain('Draf rahasia')
  })

  it('takes the invitation offline on unpublish and answers like an unknown slug', async () => {
    const { owner, id, slug } = await ownedInvitation('offline@example.com')
    await publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT })
    await unpublishInvitation({ invitationId: id, ownerId: owner.id })

    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual(
      await getPublicInvitationBySlug('slug-yang-tidak-ada', BEFORE_EVENT),
    )
  })

  it('shows "ended" after the link expiry, and nothing for suspended invitations', async () => {
    const { owner, id, slug } = await ownedInvitation('ended@example.com')
    await publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT })
    expect(await getPublicInvitationBySlug(slug, LINK_END)).toEqual({ state: 'ended' })

    await getDb().update(invitation).set({ suspendedAt: BEFORE_EVENT }).where(eq(invitation.id, id))
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })
    await expect(
      publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT }),
    ).rejects.toMatchObject({ code: 'suspended' })
  })

  it("stops customer A from publishing or unpublishing customer B's invitation", async () => {
    const a = await ownedInvitation('pemilik-a@example.com')
    const b = await ownedInvitation('pemilik-b@example.com')
    await publishInvitation({ invitationId: b.id, ownerId: b.owner.id, now: BEFORE_EVENT })

    await expect(
      publishInvitation({ invitationId: b.id, ownerId: a.owner.id, now: BEFORE_EVENT }),
    ).rejects.toMatchObject({ code: 'not_found' })
    await expect(
      unpublishInvitation({ invitationId: b.id, ownerId: a.owner.id }),
    ).rejects.toMatchObject({ code: 'not_found' })
    expect((await getPublicInvitationBySlug(b.slug, BEFORE_EVENT)).state).toBe('available')
  })

  it('audits creation, publish and unpublish with the acting customer', async () => {
    const { owner, id } = await ownedInvitation('audit-trail@example.com')
    await publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT })
    await unpublishInvitation({ invitationId: id, ownerId: owner.id })

    const entries = await getDb().select().from(auditLog).where(eq(auditLog.targetId, id))
    expect(entries.map((entry) => [entry.action, entry.actorUserId])).toEqual([
      ['invitation.created', null],
      ['invitation.published', owner.id],
      ['invitation.unpublished', owner.id],
    ])
  })
})

describe('publish guards', () => {
  it('refuses to publish once the pilot access has ended; the invitation stays a draft', async () => {
    const { owner, id, slug } = await ownedInvitation('akses-habis@example.com')
    await getDb()
      .update(invitation)
      .set({ accessExpiresAt: new Date(BEFORE_EVENT.getTime() - 1) })
      .where(eq(invitation.id, id))

    await expect(
      publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT }),
    ).rejects.toMatchObject({ code: 'access_ended' })
    const [row] = await getDb().select().from(invitation).where(eq(invitation.id, id))
    expect(row?.status).toBe('draft')
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })
  })

  it('refuses to publish media the invitation cannot use (deleted after the last save)', async () => {
    // The fixture's media ids exist in no database: like files deleted since the last save.
    const withMissingMedia = parseStoredContent(structuredClone(sample))
    const { owner, id } = await ownedInvitation('media-hilang@example.com', withMissingMedia)

    await expect(
      publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT }),
    ).rejects.toMatchObject({ code: 'media_invalid', issues: expect.arrayContaining(['cover']) })
    const [row] = await getDb().select().from(invitation).where(eq(invitation.id, id))
    expect(row?.status).toBe('draft')
  })
})

describe('guards around stored data', () => {
  it('keeps the link expiry within 2–7 days, in the service and in the database', async () => {
    const owner = await createUser('expiry-range@example.com')
    for (const linkExpiryDays of [1, 8, 365]) {
      await expect(
        createInvitation({ ownerId: owner.id, themeId: 'classic', actor: SYSTEM, linkExpiryDays }),
      ).rejects.toMatchObject({ code: 'link_expiry_invalid' })
    }
    const { id } = await createInvitation({ ownerId: owner.id, themeId: 'classic', actor: SYSTEM })
    await expect(
      getDb().update(invitation).set({ linkExpiryDays: 30 }).where(eq(invitation.id, id)),
    ).rejects.toMatchObject({
      // Drizzle wraps the D1 error; the database's own message is the cause.
      cause: expect.objectContaining({
        message: expect.stringContaining('CHECK constraint failed'),
      }),
    })
  })

  it("hides every invitation of a suspended owner (through the owner's account)", async () => {
    const { owner, id, slug } = await ownedInvitation('pemilik-dibanned@example.com')
    await publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT })
    await getDb().update(user).set({ banned: true }).where(eq(user.id, owner.id))
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })
  })

  it('answers "unavailable" for an unknown theme or a corrupt snapshot, never an error', async () => {
    const { owner, id, slug } = await ownedInvitation('snapshot-rusak@example.com')
    await publishInvitation({ invitationId: id, ownerId: owner.id, now: BEFORE_EVENT })

    await getDb()
      .update(invitation)
      .set({ publishedThemeId: 'tema-dihapus' })
      .where(eq(invitation.id, id))
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })

    await getDb()
      .update(invitation)
      .set({
        publishedThemeId: 'classic',
        // Deliberately invalid stored data (simulates a corrupt row); the type cannot express it.
        publishedContent: { schemaVersion: 1 } as unknown as InvitationContent,
      })
      .where(eq(invitation.id, id))
    expect(await getPublicInvitationBySlug(slug, BEFORE_EVENT)).toEqual({ state: 'unavailable' })
  })
})
