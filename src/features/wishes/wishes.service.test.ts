import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { buildGuestKey } from '@/features/guests/guests.schema'
import { createGuest, deleteGuest, setGuestArchived } from '@/features/guests/guests.service'
import {
  createInvitation,
  publishInvitation,
  unpublishInvitation,
} from '@/features/invitations/invitations.service'
import type { RateLimiter } from '@/features/rsvp/rsvp.service'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import { WISH_LIMITS } from './wishes.schema'
import {
  checkWishRateLimit,
  countOwnWishes,
  getGuestWish,
  listOwnWishes,
  listPublicWishes,
  rateLimitIpKey,
  setWishHidden,
  submitWish,
} from './wishes.service'
import { wish } from './wishes.table'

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

async function addGuest(ownerId: string, name = 'Budi Santoso') {
  const created = await createGuest({ ownerId, guest: { name, group: '', maxAttendees: 2 } })
  return { ...created, guestKey: buildGuestKey(created.name, created.publicId) }
}

/** A general-link wish that must be stored (no honeypot here). */
async function general(slug: string, name: string, message: string, now = NOW) {
  const stored = await submitWish({ slug, guestKey: undefined, name, message, now })
  if (!stored) throw new Error('expected a stored wish')
  return stored
}

const publicNames = async (slug: string) =>
  (await listPublicWishes({ slug, now: NOW })).wishes.map((row) => row.name)

describe('general link', () => {
  it('every send is a new wish with the typed (cleaned) name, newest first', async () => {
    const { slug } = await liveInvitation('ucapan-umum@example.com')
    await general(slug, '  Rina   Sari ', 'Selamat!', NOW)
    await general(slug, 'Rina Sari', 'Selamat lagi!', LATER)

    const { wishes } = await listPublicWishes({ slug, now: NOW })
    expect(wishes.map((row) => [row.name, row.message])).toEqual([
      ['Rina Sari', 'Selamat lagi!'],
      ['Rina Sari', 'Selamat!'],
    ])
  })

  it('refuses a missing name or an empty message', async () => {
    const { slug } = await liveInvitation('ucapan-kosong@example.com')
    await expect(general(slug, '   ', 'Selamat!')).rejects.toThrow()
    await expect(general(slug, 'Rina', ' \n\n ')).rejects.toThrow()
    expect(await publicNames(slug)).toEqual([])
  })
})

describe('personal link', () => {
  it('one wish per guest with the name from the list; resending updates it in place', async () => {
    const { ownerId, slug } = await liveInvitation('ucapan-personal@example.com')
    const guest = await addGuest(ownerId)
    const send = (message: string, now: Date) =>
      submitWish({ slug, guestKey: guest.guestKey, name: 'Nama Palsu', message, now })

    await send('Selamat!', NOW)
    expect(await publicNames(slug)).toEqual(['Budi Santoso'])
    await send('Selamat menempuh hidup baru!', LATER)

    const rows = await getDb().select().from(wish).where(eq(wish.guestId, guest.id))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      name: 'Budi Santoso',
      message: 'Selamat menempuh hidup baru!',
      createdAt: NOW,
      updatedAt: LATER,
    })
    expect(await getGuestWish(guest.id)).toEqual({ message: 'Selamat menempuh hidup baru!' })
  })

  it('editing never brings back a wish the customer hid', async () => {
    const { ownerId, slug } = await liveInvitation('ucapan-sembunyi-edit@example.com')
    const guest = await addGuest(ownerId)
    const saved = await submitWish({
      slug,
      guestKey: guest.guestKey,
      name: undefined,
      message: 'Promo!',
      now: NOW,
    })
    if (!saved) throw new Error('expected a stored wish')
    await setWishHidden({ ownerId, wishId: saved.id, hidden: true, now: NOW })
    await submitWish({
      slug,
      guestKey: guest.guestKey,
      name: undefined,
      message: 'Baik',
      now: LATER,
    })

    expect(await publicNames(slug)).toEqual([])
  })

  it('unknown, archived and other invitations’ keys cannot send', async () => {
    const a = await liveInvitation('ucapan-kunci-a@example.com')
    const b = await liveInvitation('ucapan-kunci-b@example.com')
    const guestOfA = await addGuest(a.ownerId)
    const archived = await addGuest(b.ownerId, 'Sari')
    await setGuestArchived({ ownerId: b.ownerId, guestId: archived.id, archived: true, now: NOW })

    for (const guestKey of [guestOfA.guestKey, archived.guestKey, 'budi-santoso']) {
      await expect(
        submitWish({ slug: b.slug, guestKey, name: 'Siapa', message: 'Hai', now: NOW }),
      ).rejects.toMatchObject({ code: 'unavailable' })
    }
    expect(await publicNames(b.slug)).toEqual([])
  })

  it('a guest with a wish cannot be deleted permanently', async () => {
    const { ownerId, slug } = await liveInvitation('ucapan-hapus-tamu@example.com')
    const guest = await addGuest(ownerId)
    await submitWish({ slug, guestKey: guest.guestKey, name: undefined, message: 'Hai', now: NOW })
    await setGuestArchived({ ownerId, guestId: guest.id, archived: true, now: NOW })

    await expect(deleteGuest({ ownerId, guestId: guest.id })).rejects.toMatchObject({
      code: 'has_responses',
    })
  })
})

describe('honeypot', () => {
  it('a filled honeypot looks like a success and stores nothing', async () => {
    const { ownerId, slug } = await liveInvitation('ucapan-honeypot@example.com')
    expect(
      await submitWish({
        slug,
        guestKey: undefined,
        name: 'Bot',
        message: 'Beli sekarang!',
        honeypot: 'https://spam.example',
        now: NOW,
      }),
    ).toBeNull()
    expect((await listOwnWishes({ ownerId })).wishes).toEqual([])
  })
})

describe('visibility', () => {
  it('hidden wishes are never public; the customer sees them and can show them again', async () => {
    const { ownerId, slug } = await liveInvitation('ucapan-tampil@example.com')
    await general(slug, 'Rina', 'Selamat!')
    const spam = await general(slug, 'Promo', 'Diskon besar!', LATER)

    await setWishHidden({ ownerId, wishId: spam.id, hidden: true, now: NOW })
    expect(await publicNames(slug)).toEqual(['Rina'])
    expect(await countOwnWishes({ ownerId })).toEqual({ visible: 1, hidden: 1 })
    const own = await listOwnWishes({ ownerId })
    expect(own.wishes.map((row) => [row.name, row.hiddenAt !== null])).toEqual([
      ['Promo', true],
      ['Rina', false],
    ])

    await setWishHidden({ ownerId, wishId: spam.id, hidden: false, now: NOW })
    expect(await publicNames(slug)).toEqual(['Promo', 'Rina'])
  })

  it('pages through visible wishes without skipping equal times', async () => {
    const { slug } = await liveInvitation('ucapan-halaman@example.com')
    const total = WISH_LIMITS.pageSize + 3
    for (let index = 0; index < total; index++) {
      // Same time for all: the id breaks ties, so nothing is skipped or repeated.
      await general(slug, `Tamu ${index}`, 'Selamat!', NOW)
    }

    const first = await listPublicWishes({ slug, now: NOW })
    const last = first.wishes.at(-1)
    if (!last) throw new Error('expected a first page')
    const second = await listPublicWishes({
      slug,
      now: NOW,
      before: { createdAt: last.createdAt.getTime(), id: last.id },
    })

    expect(first.hasMore).toBe(true)
    expect(second.hasMore).toBe(false)
    const ids = [...first.wishes, ...second.wishes].map((row) => row.id)
    expect(new Set(ids).size).toBe(total)
  })

  it('no wishes are listed or accepted when the section is off or the invitation unavailable', async () => {
    const content = sampleContent()
    content.rsvp.showWishes = false
    const off = await liveInvitation('ucapan-mati@example.com', content)
    const draft = await liveInvitation('ucapan-draf@example.com')
    await unpublishInvitation({ invitationId: draft.invitationId, ownerId: draft.ownerId })

    for (const slug of [off.slug, draft.slug, 'tidak-ada']) {
      await expect(general(slug, 'Rina', 'Hai')).rejects.toMatchObject({ code: 'unavailable' })
      await expect(listPublicWishes({ slug, now: NOW })).rejects.toMatchObject({
        code: 'unavailable',
      })
    }
  })

  it(`stops at ${WISH_LIMITS.perInvitation} visible wishes per invitation, on every path`, async () => {
    const { ownerId, invitationId, slug } = await liveInvitation('ucapan-batas@example.com')
    // A guest who already sent a wish before the invitation was full.
    const regular = await addGuest(ownerId, 'Tamu Lama')
    await submitWish({
      slug,
      guestKey: regular.guestKey,
      name: undefined,
      message: 'Hai',
      now: NOW,
    })
    const rows = Array.from({ length: WISH_LIMITS.perInvitation - 1 }, (_, index) => ({
      id: crypto.randomUUID(),
      invitationId,
      name: `Tamu ${index}`,
      message: 'Selamat!',
      createdAt: NOW,
      updatedAt: NOW,
    }))
    // D1 limits bound parameters per statement: insert in small chunks.
    for (let start = 0; start < rows.length; start += 12) {
      await getDb()
        .insert(wish)
        .values(rows.slice(start, start + 12))
    }
    const newcomer = await addGuest(ownerId, 'Tamu Baru')
    const personal = (guestKey: string, message: string) =>
      submitWish({ slug, guestKey, name: undefined, message, now: NOW })

    await expect(general(slug, 'Rina', 'Hai')).rejects.toMatchObject({ code: 'limit_reached' })
    await expect(personal(newcomer.guestKey, 'Hai')).rejects.toMatchObject({
      code: 'limit_reached',
    })
    // Updating a wish that already counts adds nothing: still allowed.
    await expect(personal(regular.guestKey, 'Selamat ya!')).resolves.toMatchObject({
      message: 'Selamat ya!',
    })

    // Hidden spam frees its place: the cap counts visible wishes only.
    const spamId = rows[0]?.id ?? ''
    await setWishHidden({ ownerId, wishId: spamId, hidden: true, now: NOW })
    const rina = await general(slug, 'Rina', 'Hai')
    // Full again: showing the spam again would pass the cap; a visible wish is unaffected.
    await expect(
      setWishHidden({ ownerId, wishId: spamId, hidden: false, now: NOW }),
    ).rejects.toMatchObject({ code: 'limit_reached' })
    await expect(
      setWishHidden({ ownerId, wishId: rina.id, hidden: false, now: NOW }),
    ).resolves.toBeUndefined()
  })
})

describe('isolation (AC-02)', () => {
  it("customer B can neither list nor hide customer A's wishes", async () => {
    const a = await liveInvitation('ucapan-isolasi-a@example.com')
    const b = await liveInvitation('ucapan-isolasi-b@example.com')
    const wishOfA = await general(a.slug, 'Rina', 'Selamat!')

    expect((await listOwnWishes({ ownerId: b.ownerId })).wishes).toEqual([])
    expect(await countOwnWishes({ ownerId: b.ownerId })).toEqual({ visible: 0, hidden: 0 })
    await expect(
      setWishHidden({ ownerId: b.ownerId, wishId: wishOfA.id, hidden: true, now: NOW }),
    ).rejects.toMatchObject({ code: 'not_found' })
    expect(await publicNames(a.slug)).toEqual(['Rina'])
  })
})

describe('rate-limit address key', () => {
  it('counts IPv4 per address and IPv6 per /64, however it is written', () => {
    expect(rateLimitIpKey('203.0.113.7')).toBe('ip:203.0.113.7')
    expect(rateLimitIpKey('::ffff:203.0.113.7')).toBe('ip:203.0.113.7')
    expect(rateLimitIpKey(null)).toBe('ip:unknown')
    const sameNetwork = [
      '2001:db8:abcd:12::1',
      '2001:0db8:abcd:0012:ffff:ffff:ffff:ffff',
      '2001:DB8:ABCD:12:1:2:3:4',
    ].map(rateLimitIpKey)
    expect(new Set(sameNetwork)).toEqual(new Set(['ip6:2001:db8:abcd:12::/64']))
    expect(rateLimitIpKey('2001:db8:abcd:13::1')).not.toBe(sameNetwork[0])
    expect(rateLimitIpKey('2001:db8::1')).toBe('ip6:2001:db8:0:0::/64')
  })
})

describe('rate limit (ADR: wishes by sender)', () => {
  const allow = (): RateLimiter => ({ limit: vi.fn(async () => ({ success: true })) })
  const refuse = (): RateLimiter => ({ limit: vi.fn(async () => ({ success: false })) })

  it('personal links count per link key; the general link per IP; every request per IP', async () => {
    const personal = { ip: allow(), invitation: allow(), sender: allow() }
    await checkWishRateLimit({
      slug: 'anin-adit',
      guestKey: 'budi-k7fq2xp9m3',
      ip: '203.0.113.7',
      limiters: personal,
    })
    expect(personal.invitation.limit).toHaveBeenCalledWith({ key: 'wish:anin-adit' })
    expect(personal.sender.limit).toHaveBeenCalledWith({ key: 'wish:anin-adit:k7fq2xp9m3' })
    expect(personal.ip.limit).toHaveBeenCalledWith({ key: 'wish:anin-adit:ip:203.0.113.7' })

    const anonymous = { ip: allow(), invitation: allow(), sender: allow() }
    await checkWishRateLimit({
      slug: 'anin-adit',
      guestKey: undefined,
      ip: '203.0.113.7',
      limiters: anonymous,
    })
    expect(anonymous.sender.limit).toHaveBeenCalledWith({ key: 'wish:anin-adit:ip:203.0.113.7' })
  })

  it('refuses when any limit is reached', async () => {
    for (const limiters of [
      { ip: refuse(), invitation: allow(), sender: allow() },
      { ip: allow(), invitation: allow(), sender: refuse() },
      { ip: allow(), invitation: refuse(), sender: allow() },
    ]) {
      await expect(
        checkWishRateLimit({ slug: 'anin-adit', guestKey: undefined, ip: null, limiters }),
      ).rejects.toMatchObject({ code: 'rate_limited' })
    }
  })

  it('a bot (filled honeypot) stops after the address check', async () => {
    const limiters = { ip: allow(), invitation: allow(), sender: allow() }
    expect(
      await checkWishRateLimit({
        slug: 'anin-adit',
        guestKey: undefined,
        ip: '203.0.113.7',
        honeypot: 'https://spam.example',
        limiters,
      }),
    ).toEqual({ bot: true })
    expect(limiters.ip.limit).toHaveBeenCalledOnce()
    expect(limiters.sender.limit).not.toHaveBeenCalled()
    expect(limiters.invitation.limit).not.toHaveBeenCalled()
  })

  it("a refused IP or sender never uses up the invitation's budget", async () => {
    for (const limiters of [
      { ip: refuse(), invitation: allow(), sender: allow() },
      { ip: allow(), invitation: allow(), sender: refuse() },
    ]) {
      await expect(
        checkWishRateLimit({
          slug: 'anin-adit',
          // A made-up but well-formed key: still counted under the IP first.
          guestKey: 'x-k7fq2xp9m3',
          ip: '203.0.113.7',
          limiters,
        }),
      ).rejects.toMatchObject({ code: 'rate_limited' })
      expect(limiters.invitation.limit).not.toHaveBeenCalled()
    }
  })
})
