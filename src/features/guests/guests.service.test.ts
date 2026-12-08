import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import {
  createInvitation,
  getEditorState,
  setShareMessage,
} from '@/features/invitations/invitations.service'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import { buildGuestKey, GUEST_LIMITS, PUBLIC_ID_ALPHABET, parseGuestKey } from './guests.schema'
import {
  createGuest,
  deleteGuest,
  findActiveGuestByKey,
  getGuestSummary,
  listGuests,
  newPublicId,
  regenerateGuestLink,
  setGuestArchived,
  updateGuest,
} from './guests.service'
import { guest } from './guests.table'

const NOW = new Date('2027-01-01T03:00:00Z')
const sampleContent = (): InvitationContent =>
  withoutMediaReferences(parseStoredContent(structuredClone(sample)))

// D1 is shared by the tests in this file: every customer is unique.
async function customer(email: string) {
  const owner = await createUser(email)
  const created = await createInvitation({
    ownerId: owner.id,
    themeId: 'classic',
    actor: SYSTEM,
    content: sampleContent(),
  })
  return { ownerId: owner.id, invitationId: created.id }
}

const budi = { name: 'Budi Santoso', group: 'Teman kantor', maxAttendees: 2 }

/** What the public cover gets: the name of the active guest behind a key, or null. */
async function findGuestForPublicLink(input: { invitationId: string; guestKey: string }) {
  const found = await findActiveGuestByKey(input)
  return found ? { displayName: found.name } : null
}

describe('guest list', () => {
  it('allows duplicate names; each guest gets its own link key', async () => {
    const { ownerId } = await customer('tamu-kembar@example.com')
    const first = await createGuest({ ownerId, guest: budi })
    const second = await createGuest({ ownerId, guest: budi })

    expect(first.publicId).not.toBe(second.publicId)
    const { guests } = await listGuests({ ownerId })
    expect(guests.map((row) => row.name)).toEqual(['Budi Santoso', 'Budi Santoso'])
  })

  it('stores trimmed values and no group when the group is empty', async () => {
    const { ownerId } = await customer('tamu-rapi@example.com')
    const created = await createGuest({
      ownerId,
      guest: { name: '  Sari  ', group: '  ', maxAttendees: 2 },
    })
    expect(created).toMatchObject({ name: 'Sari', group: null })
    await expect(
      createGuest({
        ownerId,
        guest: { name: 'x'.repeat(GUEST_LIMITS.nameMax + 1), group: '', maxAttendees: 2 },
      }),
    ).rejects.toThrow()
    await expect(
      createGuest({ ownerId, guest: { name: '   ', group: '', maxAttendees: 2 } }),
    ).rejects.toThrow()
  })

  it('counts only active guests for the dashboard', async () => {
    const { ownerId } = await customer('tamu-hitung@example.com')
    const kept = await createGuest({ ownerId, guest: budi })
    const archived = await createGuest({ ownerId, guest: budi })
    await setGuestArchived({ ownerId, guestId: archived.id, archived: true, now: NOW })
    expect(kept.archivedAt).toBeNull()
    expect((await getGuestSummary({ ownerId })).guests).toBe(1)
  })

  it('refuses a customer without an invitation', async () => {
    const owner = await createUser('tamu-tanpa-undangan@example.com')
    await expect(listGuests({ ownerId: owner.id })).rejects.toMatchObject({
      code: 'no_invitation',
    })
    await expect(createGuest({ ownerId: owner.id, guest: budi })).rejects.toMatchObject({
      code: 'no_invitation',
    })
  })

  it(`stops at ${GUEST_LIMITS.perInvitation} guests, archived ones included`, async () => {
    const { ownerId, invitationId } = await customer('tamu-batas@example.com')
    const rows = Array.from({ length: GUEST_LIMITS.perInvitation - 1 }, (_, index) => ({
      id: crypto.randomUUID(),
      invitationId,
      name: `Tamu ${index}`,
      publicId: newPublicId(),
      archivedAt: index === 0 ? NOW : null,
    }))
    // D1 limits bound parameters per statement: insert in small chunks.
    for (let start = 0; start < rows.length; start += 15) {
      await getDb()
        .insert(guest)
        .values(rows.slice(start, start + 15))
    }

    await expect(createGuest({ ownerId, guest: budi })).resolves.toMatchObject({ name: budi.name })
    await expect(createGuest({ ownerId, guest: budi })).rejects.toMatchObject({
      code: 'limit_reached',
    })
  })
})

describe('link keys', () => {
  it('a link key is unique within an invitation, not across invitations', async () => {
    const a = await customer('kunci-a@example.com')
    const b = await customer('kunci-b@example.com')
    const publicId = newPublicId()
    const row = (invitationId: string) => ({
      id: crypto.randomUUID(),
      invitationId,
      name: 'Sama',
      publicId,
    })

    await getDb().insert(guest).values(row(a.invitationId))
    await expect(getDb().insert(guest).values(row(a.invitationId))).rejects.toThrow()
    await expect(getDb().insert(guest).values(row(b.invitationId))).resolves.toBeDefined()
  })

  it('new keys are 10 letters drawn from the whole link alphabet', () => {
    const keys = Array.from({ length: 1000 }, () => newPublicId())
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) expect(parseGuestKey(key)).toBe(key)
    // 10,000 random letters: every one of the 32 shows up (missing one has odds below 1e-130),
    // so a key space narrowed by a bug is caught.
    expect(new Set(keys.join('')).size).toBe(PUBLIC_ID_ALPHABET.length)
  })
})

describe('personal link on the public page (AC-06)', () => {
  it('shows the name of an active guest of this invitation', async () => {
    const { ownerId, invitationId } = await customer('publik-aktif@example.com')
    const created = await createGuest({ ownerId, guest: budi })
    const key = buildGuestKey(created.name, created.publicId)

    expect(await findGuestForPublicLink({ invitationId, guestKey: key })).toEqual({
      displayName: 'Budi Santoso',
    })
  })

  it('only the key counts: a renamed guest or an edited name part still resolves', async () => {
    const { ownerId, invitationId } = await customer('publik-ganti-nama@example.com')
    const created = await createGuest({ ownerId, guest: budi })
    const oldLink = buildGuestKey(created.name, created.publicId)
    await updateGuest({
      ownerId,
      guestId: created.id,
      guest: { name: 'Budi S.', group: '', maxAttendees: 2 },
    })

    expect(await findGuestForPublicLink({ invitationId, guestKey: oldLink })).toEqual({
      displayName: 'Budi S.',
    })
    expect(
      await findGuestForPublicLink({ invitationId, guestKey: `orang-lain-${created.publicId}` }),
    ).toEqual({ displayName: 'Budi S.' })
  })

  it("never resolves another invitation's guest", async () => {
    const a = await customer('publik-silang-a@example.com')
    const b = await customer('publik-silang-b@example.com')
    const created = await createGuest({ ownerId: a.ownerId, guest: budi })
    const key = buildGuestKey(created.name, created.publicId)

    expect(await findGuestForPublicLink({ invitationId: b.invitationId, guestKey: key })).toBeNull()
  })

  it('archived guests, replaced keys and malformed keys show no name', async () => {
    const { ownerId, invitationId } = await customer('publik-tidak-berlaku@example.com')
    const archived = await createGuest({ ownerId, guest: budi })
    await setGuestArchived({ ownerId, guestId: archived.id, archived: true, now: NOW })
    const replaced = await createGuest({ ownerId, guest: budi })
    const oldKey = buildGuestKey(replaced.name, replaced.publicId)
    const renewed = await regenerateGuestLink({ ownerId, guestId: replaced.id })

    expect(
      await findGuestForPublicLink({
        invitationId,
        guestKey: buildGuestKey(archived.name, archived.publicId),
      }),
    ).toBeNull()
    expect(await findGuestForPublicLink({ invitationId, guestKey: oldKey })).toBeNull()
    expect(
      await findGuestForPublicLink({
        invitationId,
        guestKey: buildGuestKey(renewed.name, renewed.publicId),
      }),
    ).toEqual({ displayName: 'Budi Santoso' })
    for (const guestKey of ['budi-santoso', 'budi-santoso-abc', `x-${replaced.publicId}x`]) {
      expect(await findGuestForPublicLink({ invitationId, guestKey })).toBeNull()
    }
  })

  it('a restored guest resolves again', async () => {
    const { ownerId, invitationId } = await customer('publik-pulih@example.com')
    const created = await createGuest({ ownerId, guest: budi })
    await setGuestArchived({ ownerId, guestId: created.id, archived: true, now: NOW })
    await setGuestArchived({ ownerId, guestId: created.id, archived: false, now: NOW })

    expect(
      await findGuestForPublicLink({
        invitationId,
        guestKey: buildGuestKey(created.name, created.publicId),
      }),
    ).toEqual({ displayName: 'Budi Santoso' })
  })
})

describe('permanent delete', () => {
  it('only removes archived guests', async () => {
    const { ownerId } = await customer('hapus-arsip@example.com')
    const created = await createGuest({ ownerId, guest: budi })

    await expect(deleteGuest({ ownerId, guestId: created.id })).rejects.toMatchObject({
      code: 'not_archived',
    })
    await setGuestArchived({ ownerId, guestId: created.id, archived: true, now: NOW })
    await deleteGuest({ ownerId, guestId: created.id })
    expect((await listGuests({ ownerId })).guests).toEqual([])
    await expect(deleteGuest({ ownerId, guestId: created.id })).rejects.toMatchObject({
      code: 'not_found',
    })
  })
})

describe('isolation (AC-02)', () => {
  it("customer B can neither see nor change customer A's guests", async () => {
    const a = await customer('isolasi-tamu-a@example.com')
    const b = await customer('isolasi-tamu-b@example.com')
    const created = await createGuest({ ownerId: a.ownerId, guest: budi })
    await setGuestArchived({ ownerId: a.ownerId, guestId: created.id, archived: true, now: NOW })
    const asB = { ownerId: b.ownerId, guestId: created.id }

    expect((await listGuests({ ownerId: b.ownerId })).guests).toEqual([])
    expect((await getGuestSummary({ ownerId: b.ownerId })).guests).toBe(0)
    const notFound = { code: 'not_found' }
    await expect(
      updateGuest({ ...asB, guest: { name: 'Diubah', group: '', maxAttendees: 2 } }),
    ).rejects.toMatchObject(notFound)
    await expect(setGuestArchived({ ...asB, archived: false, now: NOW })).rejects.toMatchObject(
      notFound,
    )
    await expect(regenerateGuestLink(asB)).rejects.toMatchObject(notFound)
    await expect(deleteGuest(asB)).rejects.toMatchObject(notFound)

    const [stored] = await getDb().select().from(guest).where(eq(guest.id, created.id))
    expect(stored).toMatchObject({ name: 'Budi Santoso', publicId: created.publicId })
    expect(stored?.archivedAt).toEqual(NOW)
  })
})

describe('share message (M8a)', () => {
  it("is saved for the customer's own invitation only, and null goes back to default", async () => {
    const a = await customer('pesan-a@example.com')
    const b = await customer('pesan-b@example.com')
    const stateOf = (ownerId: string) => getEditorState({ ownerId, now: NOW })
    expect((await stateOf(a.ownerId)).shareMessage).toBeNull()

    await setShareMessage({ ownerId: a.ownerId, message: 'Hai {nama_tamu} {tautan}' })
    expect((await stateOf(a.ownerId)).shareMessage).toBe('Hai {nama_tamu} {tautan}')
    expect((await stateOf(b.ownerId)).shareMessage).toBeNull()

    await setShareMessage({ ownerId: b.ownerId, message: 'Pesan B' })
    expect((await stateOf(a.ownerId)).shareMessage).toBe('Hai {nama_tamu} {tautan}')

    await setShareMessage({ ownerId: a.ownerId, message: null })
    expect((await stateOf(a.ownerId)).shareMessage).toBeNull()
  })

  it('refuses a customer without an invitation', async () => {
    const owner = await createUser('pesan-tanpa-undangan@example.com')
    await expect(setShareMessage({ ownerId: owner.id, message: 'Hai' })).rejects.toMatchObject({
      code: 'not_found',
    })
  })
})
