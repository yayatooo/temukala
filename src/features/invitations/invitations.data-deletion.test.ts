import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { auditLog } from '@/features/audit/audit.table'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import { parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { buildGuestKey } from '@/features/guests/guests.schema'
import { createGuest } from '@/features/guests/guests.service'
import { guest } from '@/features/guests/guests.table'
import { confirmUpload, requestUpload } from '@/features/media/media.service'
import { media } from '@/features/media/media.table'
import { submitRsvp } from '@/features/rsvp/rsvp.service'
import { rsvp } from '@/features/rsvp/rsvp.table'
import { submitWish } from '@/features/wishes/wishes.service'
import { wish } from '@/features/wishes/wishes.table'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import {
  createInvitation,
  deleteInvitationData,
  getPublicInvitationBySlug,
  publishInvitation,
} from './invitations.service'
import { invitation } from './invitations.table'

// Sample events are on 14 Feb 2027.
const NOW = new Date('2027-01-01T03:00:00Z')
const JPEG = [0xff, 0xd8, 0xff, 0xe0]

/** A published invitation with one guest (RSVP + wish), one general wish and one photo. */
async function invitationWithData(email: string) {
  const owner = await createUser(email)
  const created = await createInvitation({
    ownerId: owner.id,
    themeId: 'classic',
    actor: SYSTEM,
    content: withoutMediaReferences(parseStoredContent(structuredClone(sample))),
  })
  await publishInvitation({ invitationId: created.id, ownerId: owner.id, now: NOW })
  // The customer's own share message is their content too.
  await getDb()
    .update(invitation)
    .set({ shareMessage: 'Halo {nama}, ini undangan kami.' })
    .where(eq(invitation.id, created.id))
  const added = await createGuest({
    ownerId: owner.id,
    guest: { name: 'Budi Santoso', group: '', maxAttendees: 2 },
  })
  const guestKey = buildGuestKey(added.name, added.publicId)
  await submitRsvp({
    slug: created.slug,
    guestKey,
    answer: { attending: true, attendees: 2 },
    now: NOW,
  })
  await submitWish({ slug: created.slug, guestKey, name: undefined, message: 'Selamat!', now: NOW })
  await submitWish({
    slug: created.slug,
    guestKey: undefined,
    name: 'Rina',
    message: 'Bahagia selalu',
    now: NOW,
  })
  const upload = await requestUpload({
    ownerId: owner.id,
    upload: { kind: 'image', mime: 'image/jpeg', size: 1000, width: 1600, height: 1200 },
    now: NOW,
  })
  const [row] = await getDb().select().from(media).where(eq(media.id, upload.mediaId))
  if (!row) throw new Error('no media row')
  const bytes = new Uint8Array(1000)
  bytes.set(JPEG)
  await env.MEDIA.put(row.key, bytes)
  await confirmUpload({ ownerId: owner.id, mediaId: upload.mediaId, now: NOW })
  return { invitationId: created.id, slug: created.slug, mediaKey: row.key }
}

async function rowCounts(invitationId: string) {
  const db = getDb()
  return {
    guests: (await db.select().from(guest).where(eq(guest.invitationId, invitationId))).length,
    rsvps: (await db.select().from(rsvp).where(eq(rsvp.invitationId, invitationId))).length,
    wishes: (await db.select().from(wish).where(eq(wish.invitationId, invitationId))).length,
    media: (await db.select().from(media).where(eq(media.invitationId, invitationId))).length,
  }
}

const admin = { type: 'user', userId: 'admin-id' } as const

describe('deleting an invitation’s data on request (D11)', () => {
  it('refuses when the typed address does not match, and deletes nothing', async () => {
    const a = await invitationWithData('hapus-salah@example.com')
    await expect(
      deleteInvitationData({
        invitationId: a.invitationId,
        confirmSlug: 'bukan-ini',
        actor: admin,
      }),
    ).rejects.toMatchObject({ code: 'confirmation_mismatch' })
    expect(await rowCounts(a.invitationId)).toEqual({ guests: 1, rsvps: 1, wishes: 2, media: 1 })
  })

  it("removes only this invitation's guests, RSVPs, wishes, media and content; audited", async () => {
    const a = await invitationWithData('hapus-a@example.com')
    const b = await invitationWithData('hapus-b@example.com')

    const counts = await deleteInvitationData({
      invitationId: a.invitationId,
      confirmSlug: ` ${a.slug} `,
      actor: admin,
    })

    expect(counts).toEqual({ guests: 1, rsvps: 1, wishes: 2, media: 1 })
    expect(await rowCounts(a.invitationId)).toEqual({ guests: 0, rsvps: 0, wishes: 0, media: 0 })
    expect(await env.MEDIA.head(a.mediaKey)).toBeNull()
    const [row] = await getDb().select().from(invitation).where(eq(invitation.id, a.invitationId))
    expect(row).toMatchObject({
      status: 'draft',
      publishedContent: null,
      publishedThemeId: null,
      shareMessage: null,
      slug: a.slug,
    })
    expect(row?.draftContent.couple.partners[0].fullName).toBe('')
    expect(await getPublicInvitationBySlug(a.slug, NOW)).toEqual({ state: 'unavailable' })

    // The other customer's invitation is untouched.
    expect(await rowCounts(b.invitationId)).toEqual({ guests: 1, rsvps: 1, wishes: 2, media: 1 })
    expect(await env.MEDIA.head(b.mediaKey)).not.toBeNull()
    expect((await getPublicInvitationBySlug(b.slug, NOW)).state).toBe('available')

    const entries = await getDb()
      .select()
      .from(auditLog)
      .where(eq(auditLog.targetId, a.invitationId))
    const deletion = entries.find((entry) => entry.action === 'invitation.data_deleted')
    expect(deletion?.metadata).toEqual({ guests: 1, rsvps: 1, wishes: 2, media: 1 })
  })
})
