import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { user } from '@/features/auth/auth.table'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { media } from '@/features/media/media.table'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import {
  changeSlug,
  changeTheme,
  createInvitation,
  getDraftPreview,
  getEditorState,
  getPublicInvitationBySlug,
  publishInvitation,
  saveDraft,
  setLinkExpiryDays,
} from './invitations.service'
import { invitation } from './invitations.table'

// A second theme, so switching themes can be tested (the registry has one so far).
vi.mock('@/themes/registry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/themes/registry')>()
  return {
    ...actual,
    findTheme: (id: string) => {
      const classic = actual.findTheme('classic')
      return id === 'uji' && classic ? { ...classic, id: 'uji' } : actual.findTheme(id)
    },
  }
})

// Sample events are on 14 Feb 2027.
const NOW = new Date('2027-01-01T03:00:00Z')
// The fixture's media ids do not exist in the test database.
const sampleContent = (): InvitationContent =>
  withoutMediaReferences(parseStoredContent(structuredClone(sample)))

// D1 is shared by the tests in this file: every customer is unique.
async function customer(email: string, content = sampleContent()) {
  const owner = await createUser(email)
  const created = await createInvitation({
    ownerId: owner.id,
    themeId: 'classic',
    actor: SYSTEM,
    content,
  })
  return { ownerId: owner.id, invitationId: created.id, slug: created.slug }
}

async function readyMedia(
  invitationId: string,
  kind: 'image' | 'audio',
  status: 'ready' | 'pending' = 'ready',
) {
  const id = crypto.randomUUID()
  await getDb()
    .insert(media)
    .values({
      id,
      invitationId,
      key: `media/${kind === 'image' ? 'images' : 'audio'}/${id.replaceAll('-', '')}.${kind === 'image' ? 'jpg' : 'mp3'}`,
      kind,
      mime: kind === 'image' ? 'image/jpeg' : 'audio/mpeg',
      size: 1000,
      status,
      createdAt: NOW,
    })
  return id
}

describe('autosave (saveDraft)', () => {
  it('saves the draft and bumps the revision', async () => {
    const { ownerId } = await customer('simpan@example.com')
    const draft = sampleContent()
    draft.closing.message = 'Pesan baru'

    expect(await saveDraft({ ownerId, content: draft, baseRevision: 0 })).toEqual({
      draftRevision: 1,
    })
    const state = await getEditorState({ ownerId, now: NOW })
    expect(state.draft.closing.message).toBe('Pesan baru')
    expect(state.draftRevision).toBe(1)
  })

  it('refuses a save based on an older revision (another device saved first)', async () => {
    const { ownerId } = await customer('dua-perangkat@example.com')
    const fromPhone = sampleContent()
    fromPhone.closing.message = 'Dari HP'
    const fromLaptop = sampleContent()
    fromLaptop.closing.message = 'Dari laptop'

    await saveDraft({ ownerId, content: fromPhone, baseRevision: 0 })
    await expect(
      saveDraft({ ownerId, content: fromLaptop, baseRevision: 0 }),
    ).rejects.toMatchObject({
      code: 'draft_conflict',
    })
    expect((await getEditorState({ ownerId, now: NOW })).draft.closing.message).toBe('Dari HP')
  })

  it("refuses media the invitation may not use: another customer's, pending, or the wrong kind", async () => {
    const a = await customer('media-a-editor@example.com')
    const b = await customer('media-b-editor@example.com')
    const foreignPhoto = await readyMedia(a.invitationId, 'image')
    const ownPhoto = await readyMedia(b.invitationId, 'image')
    const ownTrack = await readyMedia(b.invitationId, 'audio')
    const ownPending = await readyMedia(b.invitationId, 'image', 'pending')

    const attempts: [string, (content: InvitationContent) => void][] = [
      ['foreign', (c) => (c.cover.photo = { mediaId: foreignPhoto })],
      ['audio as photo', (c) => (c.gallery.photos = [{ mediaId: ownTrack }])],
      ['photo as music', (c) => (c.music = { enabled: true, track: { mediaId: ownPhoto } })],
      ['not ready yet', (c) => (c.cover.photo = { mediaId: ownPending })],
      // One id in two slots: fine as music, not as a photo.
      [
        'audio used as photo and music',
        (c) => {
          c.cover.photo = { mediaId: ownTrack }
          c.music = { enabled: true, track: { mediaId: ownTrack } }
        },
      ],
    ]
    for (const [, change] of attempts) {
      const content = sampleContent()
      change(content)
      await expect(
        saveDraft({ ownerId: b.ownerId, content, baseRevision: 0 }),
      ).rejects.toMatchObject({
        code: 'media_invalid',
      })
    }

    const valid = sampleContent()
    valid.cover.photo = { mediaId: ownPhoto }
    valid.music = { enabled: true, track: { mediaId: ownTrack } }
    await expect(
      saveDraft({ ownerId: b.ownerId, content: valid, baseRevision: 0 }),
    ).resolves.toEqual({
      draftRevision: 1,
    })
  })

  it("only ever changes the signed-in customer's own invitation", async () => {
    const a = await customer('pemilik-a-editor@example.com')
    const b = await customer('pemilik-b-editor@example.com')
    const change = sampleContent()
    change.closing.message = 'Milik B'

    await saveDraft({ ownerId: b.ownerId, content: change, baseRevision: 0 })

    expect((await getEditorState({ ownerId: a.ownerId, now: NOW })).draft.closing.message).not.toBe(
      'Milik B',
    )
  })

  it('keeps draft edits private until they are published (AC-05)', async () => {
    const { ownerId, invitationId, slug } = await customer('privat@example.com')
    await publishInvitation({ invitationId, ownerId, now: NOW })
    const edited = sampleContent()
    edited.closing.message = 'Belum diterbitkan'

    await saveDraft({ ownerId, content: edited, baseRevision: 0 })

    expect(JSON.stringify(await getPublicInvitationBySlug(slug, NOW))).not.toContain(
      'Belum diterbitkan',
    )
    expect((await getDraftPreview({ ownerId })).content.closing.message).toBe('Belum diterbitkan')
    expect((await getEditorState({ ownerId, now: NOW })).hasUnpublishedChanges).toBe(true)

    await publishInvitation({ invitationId, ownerId, now: NOW })
    expect((await getEditorState({ ownerId, now: NOW })).hasUnpublishedChanges).toBe(false)
  })
})

describe('theme, slug and link expiry', () => {
  it('switching themes keeps every piece of content (AC-03); guests keep the published theme', async () => {
    const { ownerId, invitationId, slug } = await customer('ganti-tema@example.com')
    await publishInvitation({ invitationId, ownerId, now: NOW })
    const before = (await getEditorState({ ownerId, now: NOW })).draft

    await changeTheme({ ownerId, themeId: 'uji' })

    const after = await getEditorState({ ownerId, now: NOW })
    expect(after.themeId).toBe('uji')
    expect(after.draft).toEqual(before)
    expect(after.hasUnpublishedChanges).toBe(true)
    expect(await getPublicInvitationBySlug(slug, NOW)).toMatchObject({ themeId: 'classic' })
    await expect(changeTheme({ ownerId, themeId: 'tidak-ada' })).rejects.toMatchObject({
      code: 'theme_unavailable',
    })
  })

  it('changes the slug only before the first publish, and never to a taken one', async () => {
    const other = await customer('slug-lain-editor@example.com')
    const { ownerId, invitationId } = await customer('slug-editor@example.com')

    await changeSlug({ ownerId, slug: 'nama-baru-editor' })
    expect((await getEditorState({ ownerId, now: NOW })).slug).toBe('nama-baru-editor')
    await expect(changeSlug({ ownerId, slug: other.slug })).rejects.toMatchObject({
      code: 'slug_taken',
    })
    // The slug policy applies here too: reserved words and invalid formats.
    for (const slug of ['admin', 'privacy', 'Nama Baru', 'ab']) {
      await expect(changeSlug({ ownerId, slug })).rejects.toMatchObject({ code: 'slug_invalid' })
    }
    expect((await getEditorState({ ownerId, now: NOW })).slug).toBe('nama-baru-editor')

    await publishInvitation({ invitationId, ownerId, now: NOW })
    await expect(changeSlug({ ownerId, slug: 'terlambat' })).rejects.toMatchObject({
      code: 'slug_locked',
    })
  })

  it('sets the link expiry within 2–7 days, but not once the link has ended', async () => {
    const { ownerId, invitationId } = await customer('masa-link@example.com')
    await setLinkExpiryDays({ ownerId, days: 3, now: NOW })
    expect((await getEditorState({ ownerId, now: NOW })).linkExpiryDays).toBe(3)
    await expect(setLinkExpiryDays({ ownerId, days: 8, now: NOW })).rejects.toMatchObject({
      code: 'link_expiry_invalid',
    })

    await publishInvitation({ invitationId, ownerId, now: NOW })
    const afterEnd = new Date('2027-03-01T00:00:00Z')
    await expect(setLinkExpiryDays({ ownerId, days: 7, now: afterEnd })).rejects.toMatchObject({
      code: 'link_ended',
    })
  })

  it('answers not_found for a customer without an invitation', async () => {
    const lonely = await createUser('tanpa-undangan-editor@example.com')
    await expect(getEditorState({ ownerId: lonely.id, now: NOW })).rejects.toMatchObject({
      code: 'not_found',
    })
    // Untouched: the user row exists and has no invitation.
    expect(
      await getDb().select().from(invitation).where(eq(invitation.ownerId, lonely.id)),
    ).toHaveLength(0)
    expect(await getDb().select().from(user).where(eq(user.id, lonely.id))).toHaveLength(1)
  })
})

describe('editor edge cases', () => {
  it('accepts and publishes an event without an end time (cleared to empty)', async () => {
    const { ownerId } = await customer('tanpa-jam-selesai@example.com')
    const content = sampleContent()
    content.events = content.events.map((event) => ({ ...event, endTime: '' }))
    await expect(saveDraft({ ownerId, content, baseRevision: 0 })).resolves.toEqual({
      draftRevision: 1,
    })
    const { invitationId } = await getEditorState({ ownerId, now: NOW })
    await expect(publishInvitation({ invitationId, ownerId, now: NOW })).resolves.toBeUndefined()
  })
})
