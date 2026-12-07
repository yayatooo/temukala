// Local development only: one sample invitation per public state, for manual testing of
// `/$weddingSlug`. Uses the production services (create + publish) and is idempotent.
// Exposed only through the DEV-only /api/dev/seed route.
import { eq, or } from 'drizzle-orm'
import { ROLES } from '@/features/auth/roles'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { auth } from '@/server/auth'
import { getDb } from '@/server/db'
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
    await getDb()
      .delete(invitation)
      .where(or(eq(invitation.slug, devInvitation.slug), eq(invitation.ownerId, owner.id)))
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
  return DEV_INVITATIONS.map(({ slug, expected }) => ({ url: `/${slug}`, expected }))
}
