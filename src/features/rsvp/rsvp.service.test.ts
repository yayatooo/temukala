import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { buildGuestKey } from '@/features/guests/guests.schema'
import {
  createGuest,
  deleteGuest,
  getGuestSummary,
  setGuestArchived,
  updateGuest,
} from '@/features/guests/guests.service'
import {
  createInvitation,
  publishInvitation,
  setInvitationSuspended,
  unpublishInvitation,
} from '@/features/invitations/invitations.service'
import { getDb } from '@/server/db'
import type { RateLimiter } from '@/server/rate-limit'
import sample from '@/themes/fixtures/sample-invitation.json'
import { checkRsvpRateLimit, getRsvpAnswer, submitRsvp } from './rsvp.service'
import { rsvp } from './rsvp.table'

// Sample events are on 14 Feb 2027.
const NOW = new Date('2027-01-01T03:00:00Z')
const LATER = new Date('2027-01-02T03:00:00Z')
const sampleContent = (): InvitationContent =>
  withoutMediaReferences(parseStoredContent(structuredClone(sample)))

// D1 is shared by the tests in this file: every customer is unique.
async function liveInvitation(email: string, content = sampleContent()) {
  const owner = await createUser(email)
  const created = await createInvitation({
    ownerId: owner.id,
    themeId: 'classic',
    actor: SYSTEM,
    content,
  })
  await publishInvitation({ invitationId: created.id, ownerId: owner.id, now: NOW })
  return { ownerId: owner.id, invitationId: created.id, slug: created.slug }
}

async function addGuest(ownerId: string, maxAttendees = 2) {
  const created = await createGuest({
    ownerId,
    guest: { name: 'Budi Santoso', group: '', maxAttendees },
  })
  return { ...created, guestKey: buildGuestKey(created.name, created.publicId) }
}

const rowsFor = (guestId: string) => getDb().select().from(rsvp).where(eq(rsvp.guestId, guestId))

const coming = (attendees: number) => ({ attending: true as const, attendees })
const notComing = { attending: false as const }

describe('answering (AC-07, AC-09)', () => {
  it('a second answer updates the same row; the first answer time is kept', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-ubah@example.com')
    const guest = await addGuest(ownerId)

    await submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(2), now: NOW })
    expect(
      await submitRsvp({ slug, guestKey: guest.guestKey, answer: notComing, now: LATER }),
    ).toEqual({ attending: false, attendees: 0 })

    const rows = await rowsFor(guest.id)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      attending: false,
      attendees: 0,
      respondedAt: NOW,
      updatedAt: LATER,
    })
  })

  it('retried requests arriving together never create a second answer', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-ulang@example.com')
    const guest = await addGuest(ownerId)

    await Promise.all(
      Array.from({ length: 5 }, () =>
        submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(1), now: NOW }),
      ),
    )
    expect(await rowsFor(guest.id)).toHaveLength(1)
    expect((await getGuestSummary({ ownerId })).attendingPeople).toBe(1)
  })

  it("respects the guest's attendee limit", async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-batas@example.com')
    const guest = await addGuest(ownerId, 3)

    await expect(
      submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(4), now: NOW }),
    ).rejects.toMatchObject({ code: 'too_many_attendees' })
    expect(await rowsFor(guest.id)).toHaveLength(0)
    await expect(
      submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(3), now: NOW }),
    ).resolves.toEqual({ attending: true, attendees: 3 })
  })

  it('the personal page reads back the saved answer', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-baca@example.com')
    const guest = await addGuest(ownerId)
    expect(await getRsvpAnswer(guest.id)).toBeNull()
    await submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(2), now: NOW })
    expect(await getRsvpAnswer(guest.id)).toEqual({ attending: true, attendees: 2 })
  })
})

describe('who cannot answer', () => {
  const unavailable = { code: 'unavailable' }

  it('the general link, malformed and unknown keys', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-umum@example.com')
    const guest = await addGuest(ownerId)
    const unknownKey = guest.guestKey.replace(/.$/, (last) => (last === 'a' ? 'b' : 'a'))

    for (const guestKey of ['', slug, 'budi-santoso', unknownKey]) {
      await expect(
        submitRsvp({ slug, guestKey, answer: coming(1), now: NOW }),
      ).rejects.toMatchObject(unavailable)
    }
    expect(await rowsFor(guest.id)).toHaveLength(0)
  })

  it("another invitation's guest key", async () => {
    const a = await liveInvitation('rsvp-silang-a@example.com')
    const b = await liveInvitation('rsvp-silang-b@example.com')
    const guestOfA = await addGuest(a.ownerId)

    await expect(
      submitRsvp({ slug: b.slug, guestKey: guestOfA.guestKey, answer: coming(1), now: NOW }),
    ).rejects.toMatchObject(unavailable)
    expect(await rowsFor(guestOfA.id)).toHaveLength(0)
  })

  it('an archived guest', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-arsip@example.com')
    const guest = await addGuest(ownerId)
    await setGuestArchived({ ownerId, guestId: guest.id, archived: true, now: NOW })

    await expect(
      submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(1), now: NOW }),
    ).rejects.toMatchObject(unavailable)
  })

  it('an invitation that is unpublished, suspended or past its link expiry', async () => {
    const draft = await liveInvitation('rsvp-draf@example.com')
    const draftGuest = await addGuest(draft.ownerId)
    await unpublishInvitation({ invitationId: draft.invitationId, ownerId: draft.ownerId })

    const suspended = await liveInvitation('rsvp-tangguh@example.com')
    const suspendedGuest = await addGuest(suspended.ownerId)
    await setInvitationSuspended({
      invitationId: suspended.invitationId,
      suspended: true,
      actor: SYSTEM,
      now: NOW,
    })

    const live = await liveInvitation('rsvp-lewat@example.com')
    const liveGuest = await addGuest(live.ownerId)
    const afterExpiry = new Date('2027-03-01T00:00:00Z')

    for (const [slug, guestKey, now] of [
      [draft.slug, draftGuest.guestKey, NOW],
      [suspended.slug, suspendedGuest.guestKey, NOW],
      [live.slug, liveGuest.guestKey, afterExpiry],
    ] as const) {
      await expect(submitRsvp({ slug, guestKey, answer: coming(1), now })).rejects.toMatchObject(
        unavailable,
      )
    }
  })

  it('an invitation whose published RSVP section is off', async () => {
    const content = sampleContent()
    content.rsvp.enabled = false
    const { ownerId, slug } = await liveInvitation('rsvp-mati@example.com', content)
    const guest = await addGuest(ownerId)

    await expect(
      submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(1), now: NOW }),
    ).rejects.toMatchObject(unavailable)
  })
})

describe('customer side', () => {
  it('the attendee limit cannot go below what the guest confirmed', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-turun@example.com')
    const guest = await addGuest(ownerId, 5)
    await submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(4), now: NOW })
    const edit = (maxAttendees: number) =>
      updateGuest({
        ownerId,
        guestId: guest.id,
        guest: { name: guest.name, group: '', maxAttendees },
      })

    await expect(edit(3)).rejects.toMatchObject({ code: 'below_rsvp' })
    await expect(edit(4)).resolves.toMatchObject({ maxAttendees: 4 })
  })

  it('archiving keeps the answer out of the counts; restoring brings it back', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-pulih@example.com')
    const guest = await addGuest(ownerId, 3)
    await submitRsvp({ slug, guestKey: guest.guestKey, answer: coming(3), now: NOW })

    await setGuestArchived({ ownerId, guestId: guest.id, archived: true, now: NOW })
    expect(await getGuestSummary({ ownerId })).toMatchObject({ guests: 0, attendingPeople: 0 })
    await setGuestArchived({ ownerId, guestId: guest.id, archived: false, now: NOW })
    expect(await getGuestSummary({ ownerId })).toMatchObject({ guests: 1, attendingPeople: 3 })
  })

  it('a guest who answered cannot be deleted; archived guests leave the counts', async () => {
    const { ownerId, slug } = await liveInvitation('rsvp-hapus@example.com')
    const answered = await addGuest(ownerId, 5)
    const declined = await addGuest(ownerId)
    await addGuest(ownerId)
    await submitRsvp({ slug, guestKey: answered.guestKey, answer: coming(4), now: NOW })
    await submitRsvp({ slug, guestKey: declined.guestKey, answer: notComing, now: NOW })

    expect(await getGuestSummary({ ownerId })).toEqual({
      guests: 3,
      pending: 1,
      attending: 1,
      attendingPeople: 4,
      declined: 1,
    })

    await setGuestArchived({ ownerId, guestId: answered.id, archived: true, now: NOW })
    await expect(deleteGuest({ ownerId, guestId: answered.id })).rejects.toMatchObject({
      code: 'has_responses',
    })
    expect(await rowsFor(answered.id)).toHaveLength(1)
    expect(await getGuestSummary({ ownerId })).toMatchObject({
      guests: 2,
      attending: 0,
      attendingPeople: 0,
    })
  })
})

describe('rate limit (ADR: rate-limit public RSVP)', () => {
  const allow = (): RateLimiter => ({ limit: vi.fn(async () => ({ success: true })) })
  const refuse = (): RateLimiter => ({ limit: vi.fn(async () => ({ success: false })) })
  const guestKey = 'budi-santoso-k7fq2xp9m3'

  it('checks the invitation and the guest, keyed by slug and link key (not IP)', async () => {
    const limiters = { invitation: allow(), guest: allow() }
    await checkRsvpRateLimit({ slug: 'anin-adit', guestKey, limiters })
    expect(limiters.invitation.limit).toHaveBeenCalledWith({ key: 'rsvp:anin-adit' })
    expect(limiters.guest.limit).toHaveBeenCalledWith({ key: 'rsvp:anin-adit:k7fq2xp9m3' })
  })

  it('refuses when either limit is reached', async () => {
    await expect(
      checkRsvpRateLimit({
        slug: 'anin-adit',
        guestKey,
        limiters: { invitation: refuse(), guest: allow() },
      }),
    ).rejects.toMatchObject({ code: 'rate_limited' })
    await expect(
      checkRsvpRateLimit({
        slug: 'anin-adit',
        guestKey,
        limiters: { invitation: allow(), guest: refuse() },
      }),
    ).rejects.toMatchObject({ code: 'rate_limited' })
  })

  it('malformed keys only count for the invitation', async () => {
    const limiters = { invitation: allow(), guest: allow() }
    await checkRsvpRateLimit({ slug: 'anin-adit', guestKey: 'apa-saja', limiters })
    expect(limiters.invitation.limit).toHaveBeenCalledOnce()
    expect(limiters.guest.limit).not.toHaveBeenCalled()
  })

  it('both bindings are configured (a first request is allowed)', async () => {
    // Only wiring: counting windows are Cloudflare's (and Miniflare's) business, and they follow
    // the clock minute, so a counting test here could not be deterministic.
    const key = `rsvp:uji-binding:${crypto.randomUUID()}`
    expect(await env.RSVP_GUEST_LIMITER.limit({ key })).toMatchObject({ success: true })
    expect(await env.RSVP_INVITATION_LIMITER.limit({ key })).toMatchObject({ success: true })
  })
})
