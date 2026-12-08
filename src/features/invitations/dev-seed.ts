// Local development only: one sample invitation per public state, for manual testing of
// `/$weddingSlug`. Uses the production services (create + publish) and is idempotent.
// Exposed only through the DEV-only /api/dev/seed route.
import { eq, inArray, or, type SQL } from 'drizzle-orm'
import { ROLES } from '@/features/auth/roles'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { buildGuestKey } from '@/features/guests/guests.schema'
import { createGuest } from '@/features/guests/guests.service'
import { guest } from '@/features/guests/guests.table'
import { media } from '@/features/media/media.table'
import { submitRsvp } from '@/features/rsvp/rsvp.service'
import { rsvp } from '@/features/rsvp/rsvp.table'
import { setWishHidden, submitWish } from '@/features/wishes/wishes.service'
import { wish } from '@/features/wishes/wishes.table'
import { auth } from '@/server/auth'
import { getDb } from '@/server/db'
import { env } from '@/server/env'
import sampleInvitation from '@/themes/fixtures/sample-invitation.json'
import { createInvitation, publishInvitation } from './invitations.service'
import { invitation } from './invitations.table'

type DevInvitation = {
  slug: string
  ownerEmail: string
  ownerName: string
  /** What a guest should see at /<slug>. */
  expected: 'tampil' | 'belum tersedia (draf)' | 'belum tersedia (ditangguhkan)' | 'sudah berakhir'
  /** Event dates relative to today, so the seed stays valid over time. */
  eventDayOffset: number
  publish: boolean
  suspend: boolean
}

export const DEV_INVITATIONS: DevInvitation[] = [
  {
    slug: 'anin-adit',
    ownerEmail: 'customer@temukala.test',
    ownerName: 'Aditya Pratama',
    expected: 'tampil',
    eventDayOffset: 30,
    publish: true,
    suspend: false,
  },
  {
    slug: 'contoh-draf',
    ownerEmail: 'pemilik-draf@temukala.test',
    ownerName: 'Pemilik Draf',
    expected: 'belum tersedia (draf)',
    eventDayOffset: 30,
    publish: false,
    suspend: false,
  },
  {
    slug: 'contoh-ditangguhkan',
    ownerEmail: 'pemilik-ditangguhkan@temukala.test',
    ownerName: 'Pemilik Ditangguhkan',
    expected: 'belum tersedia (ditangguhkan)',
    eventDayOffset: 30,
    publish: true,
    suspend: true,
  },
  {
    slug: 'contoh-berakhir',
    ownerEmail: 'pemilik-berakhir@temukala.test',
    ownerName: 'Pemilik Berakhir',
    expected: 'sudah berakhir',
    eventDayOffset: -30,
    publish: true,
    suspend: false,
  },
]

function contentWithEventsOn(dayOffset: number, now: Date): InvitationContent {
  // The fixture's media ids do not exist here; the editor would refuse them on save.
  const content = withoutMediaReferences(parseStoredContent(structuredClone(sampleInvitation)))
  const day = new Date(now)
  day.setUTCDate(day.getUTCDate() + dayOffset)
  const date = day.toISOString().slice(0, 10)
  content.events = content.events.map((event) => ({ ...event, date }))
  return content
}

/** Media rows block deleting their invitation (FK RESTRICT): remove files and rows first. */
async function removeMediaOf(invitations: SQL | undefined) {
  const rows = await getDb()
    .select({ id: media.id, key: media.key })
    .from(media)
    .innerJoin(invitation, eq(invitation.id, media.invitationId))
    .where(invitations)
  if (rows.length === 0) return
  await env.MEDIA.delete(rows.map((row) => row.key))
  await getDb()
    .delete(media)
    .where(
      inArray(
        media.id,
        rows.map((row) => row.id),
      ),
    )
}

/** Wish, RSVP and guest rows block deleting their invitation (FK RESTRICT) too. */
async function removeGuestsOf(invitations: SQL | undefined) {
  const ids = await getDb().select({ id: invitation.id }).from(invitation).where(invitations)
  if (ids.length === 0) return
  await getDb()
    .delete(wish)
    .where(
      inArray(
        wish.invitationId,
        ids.map((row) => row.id),
      ),
    )
  await getDb()
    .delete(rsvp)
    .where(
      inArray(
        rsvp.invitationId,
        ids.map((row) => row.id),
      ),
    )
  await getDb()
    .delete(guest)
    .where(
      inArray(
        guest.invitationId,
        ids.map((row) => row.id),
      ),
    )
}

/** Sample guests on the live invitation, to open personal links (M8). */
const DEV_GUESTS = [
  { name: 'Budi Santoso', group: 'Teman kantor', maxAttendees: 2 },
  { name: 'Keluarga Bpk. Hartono', group: 'Keluarga', maxAttendees: 5 },
  { name: 'Sari Wulandari', group: 'Teman kantor', maxAttendees: 1 },
]

/** Recreates the sample invitations (and their owners when missing). */
export async function seedDevInvitations(now = new Date()) {
  const ctx = await auth.$context
  for (const devInvitation of DEV_INVITATIONS) {
    let owner = (await ctx.internalAdapter.findUserByEmail(devInvitation.ownerEmail))?.user
    if (!owner) {
      owner = (
        await auth.api.createUser({
          body: {
            email: devInvitation.ownerEmail,
            name: devInvitation.ownerName,
            role: ROLES.customer,
          },
        })
      ).user
    }

    // One invitation per owner: also replace one the owner created while testing (e.g. via admin).
    const replaced = or(eq(invitation.slug, devInvitation.slug), eq(invitation.ownerId, owner.id))
    await removeMediaOf(replaced)
    await removeGuestsOf(replaced)
    await getDb().delete(invitation).where(replaced)
    const { id } = await createInvitation({
      ownerId: owner.id,
      themeId: 'classic',
      actor: { type: 'system' },
      slug: devInvitation.slug,
      content: contentWithEventsOn(devInvitation.eventDayOffset, now),
    })
    if (devInvitation.publish) {
      await publishInvitation({ invitationId: id, ownerId: owner.id, now })
    }
    if (devInvitation.suspend) {
      await getDb().update(invitation).set({ suspendedAt: now }).where(eq(invitation.id, id))
    }
  }
  const links: { url: string; expected: string }[] = DEV_INVITATIONS.map(({ slug, expected }) => ({
    url: `/${slug}`,
    expected,
  }))
  const [live] = DEV_INVITATIONS
  const liveOwner = live && (await ctx.internalAdapter.findUserByEmail(live.ownerEmail))?.user
  if (!live || !liveOwner) return links
  for (const sampleGuest of DEV_GUESTS) {
    const created = await createGuest({ ownerId: liveOwner.id, guest: sampleGuest })
    const guestKey = buildGuestKey(created.name, created.publicId)
    links.push({
      url: `/${live.slug}/${guestKey}`,
      expected: `tampil dengan nama ${created.name}`,
    })
    // Sample answers for the RSVP summary (M9): the family comes with 4, Sari cannot come.
    if (sampleGuest.name === 'Keluarga Bpk. Hartono') {
      await submitRsvp({
        slug: live.slug,
        guestKey,
        answer: { attending: true, attendees: 4 },
        now,
      })
    }
    if (sampleGuest.name === 'Sari Wulandari') {
      await submitRsvp({ slug: live.slug, guestKey, answer: { attending: false }, now })
    }
    // Sample wish from a personal link (M10).
    if (sampleGuest.name === 'Keluarga Bpk. Hartono') {
      await submitWish({
        slug: live.slug,
        guestKey,
        name: undefined,
        message: 'Selamat menempuh hidup baru, semoga menjadi keluarga yang bahagia.',
        now,
      })
    }
  }
  // Sample wishes from the general link; one hidden by the customer.
  for (const [name, message] of [
    ['Rina', 'Selamat ya Anin dan Adit! Bahagia selalu.'],
    ['Akun Promo', 'Dapatkan diskon besar di toko kami!'],
  ] as const) {
    const created = await submitWish({ slug: live.slug, guestKey: undefined, name, message, now })
    if (name === 'Akun Promo' && created) {
      await setWishHidden({ ownerId: liveOwner.id, wishId: created.id, hidden: true, now })
    }
  }
  return links
}
