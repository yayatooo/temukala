// Invitation content contract v1 (PRD §8). Shared by the editor (M7), publish validation (M4)
// and themes. Content is separate from presentation: themes only read it.
//
// TODO(ADR-0004/0009): ADR 0004 and 0009 are not in the repo yet. This contract follows
// PRD §8 and docs/phase-plan.md (M3). Re-check required fields, the Gift section (PRD says
// "deferred for pilot", the phase plan allows up to 3 accounts) and Music rules once the
// ADRs are imported.
import { z } from 'zod'

export const CONTENT_SCHEMA_VERSION = 1

export const CONTENT_LIMITS = {
  events: 5,
  loveStoryItems: 10,
  galleryPhotos: 24,
  giftAccounts: 3,
} as const

/** Indonesian time zones (no daylight saving). */
export const EVENT_TIME_ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] as const
export type EventTimeZone = (typeof EVENT_TIME_ZONES)[number]

const text = (max: number) => z.string().trim().max(max)

/** A reference to an uploaded file (M6). Themes receive the resolved file separately. */
const mediaRefSchema = z.object({ mediaId: z.string().min(1).max(100) })
export type MediaRef = z.infer<typeof mediaRefSchema>

const partnerSchema = z.object({
  fullName: text(120),
  nickname: text(40).optional(),
  /** e.g. "Putri dari Bapak Ahmad & Ibu Siti". */
  parents: text(200).optional(),
  bio: text(500).optional(),
  photo: mediaRefSchema.optional(),
})

const eventSchema = z.object({
  name: text(80),
  /**
   * Calendar date in the event's time zone, `YYYY-MM-DD`. A real date (no 30 February):
   * an impossible date would break date formatting while the invitation renders.
   * Date, time and zone are required even in drafts; the editor (M7) always fills them.
   */
  date: z.iso.date({ message: 'Tanggal tidak valid.' }),
  /** `HH:mm`, 24-hour, in the event's time zone. */
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Jam tidak valid.'),
  /** `HH:mm`, or empty when the event has no fixed end (the editor clears it to ''). */
  endTime: z
    .union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Jam tidak valid.')])
    .optional(),
  timeZone: z.enum(EVENT_TIME_ZONES),
  venueName: text(120),
  address: text(300),
  /** Empty while the customer has not added a map link. */
  mapUrl: z
    .union([z.literal(''), z.url({ protocol: /^https$/, message: 'Gunakan tautan https.' })])
    .optional(),
})
export type InvitationEvent = z.infer<typeof eventSchema>

/**
 * The invitation's own wording (M11): couples and parents write differently. Optional so
 * content saved before M11 stays valid (no schema version change); empty strings mean
 * "leave it out".
 */
export const wordsSchema = z.object({
  /** Salam & kata pengantar, shown before the couple. */
  opening: text(1000),
  /** The line(s) before who invites, e.g. "Kami yang berbahagia," (may hold a closing salam). */
  hostIntro: text(200),
  /** Who invites, e.g. "Keluarga Bapak Ahmad & Ibu Siti". Empty: the couple's names. */
  hosts: text(300),
})
export type InvitationWords = z.infer<typeof wordsSchema>

export const EMPTY_WORDS: InvitationWords = { opening: '', hostIntro: '', hosts: '' }

const giftAccountSchema = z.object({
  bankName: text(60),
  accountNumber: z.string().regex(/^[0-9 -]{0,30}$/, 'Nomor rekening hanya angka.'),
  accountHolder: text(120),
})

/** The stored shape: lenient so an unfinished draft can be saved (autosave, M7). */
export const invitationContentSchema = z.object({
  schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
  cover: z.object({
    title: text(80),
    photo: mediaRefSchema.optional(),
  }),
  couple: z.object({ partners: z.tuple([partnerSchema, partnerSchema]) }),
  words: wordsSchema.optional(),
  events: z.array(eventSchema).max(CONTENT_LIMITS.events),
  // Optional sections: `enabled` hides a section without deleting its content (PRD §8).
  countdown: z.object({ enabled: z.boolean() }),
  loveStory: z.object({
    enabled: z.boolean(),
    items: z
      .array(z.object({ date: text(40).optional(), title: text(80), story: text(1000) }))
      .max(CONTENT_LIMITS.loveStoryItems),
  }),
  gallery: z.object({
    enabled: z.boolean(),
    photos: z.array(mediaRefSchema).max(CONTENT_LIMITS.galleryPhotos),
  }),
  gift: z.object({
    enabled: z.boolean(),
    accounts: z.array(giftAccountSchema).max(CONTENT_LIMITS.giftAccounts),
  }),
  rsvp: z.object({ enabled: z.boolean(), showWishes: z.boolean() }),
  music: z.object({ enabled: z.boolean(), track: mediaRefSchema.optional() }),
  closing: z.object({ enabled: z.boolean(), message: text(500) }),
})

export type InvitationContent = z.infer<typeof invitationContentSchema>

/** Optional sections a theme may or may not support. */
export const OPTIONAL_SECTIONS = [
  'countdown',
  'loveStory',
  'gallery',
  'gift',
  'rsvp',
  'music',
  'closing',
] as const
export type OptionalSection = (typeof OPTIONAL_SECTIONS)[number]

/**
 * Content that is complete enough to publish: required sections are filled and every
 * enabled optional section has what it needs. Disabled sections are not checked.
 */
export const publishableContentSchema = invitationContentSchema.superRefine((content, ctx) => {
  const required = (ok: boolean, path: (string | number)[], message: string) => {
    if (!ok) ctx.addIssue({ code: 'custom', path, message })
  }

  content.couple.partners.forEach((partner, index) => {
    required(
      partner.fullName !== '',
      ['couple', 'partners', index, 'fullName'],
      'Isi nama mempelai.',
    )
  })

  required(content.events.length > 0, ['events'], 'Tambahkan minimal satu acara.')
  content.events.forEach((event, index) => {
    required(event.name !== '', ['events', index, 'name'], 'Isi nama acara.')
    required(event.venueName !== '', ['events', index, 'venueName'], 'Isi nama tempat.')
    required(event.address !== '', ['events', index, 'address'], 'Isi alamat acara.')
  })

  if (content.loveStory.enabled) {
    required(content.loveStory.items.length > 0, ['loveStory', 'items'], 'Tambahkan cerita.')
    content.loveStory.items.forEach((item, index) => {
      required(item.title !== '', ['loveStory', 'items', index, 'title'], 'Isi judul cerita.')
      required(item.story !== '', ['loveStory', 'items', index, 'story'], 'Isi cerita.')
    })
  }
  if (content.gallery.enabled) {
    required(content.gallery.photos.length > 0, ['gallery', 'photos'], 'Tambahkan foto.')
  }
  if (content.gift.enabled) {
    required(content.gift.accounts.length > 0, ['gift', 'accounts'], 'Tambahkan rekening.')
    content.gift.accounts.forEach((account, index) => {
      const complete =
        account.bankName !== '' && /\d/.test(account.accountNumber) && account.accountHolder !== ''
      required(complete, ['gift', 'accounts', index], 'Lengkapi data rekening.')
    })
  }
  if (content.music.enabled) {
    required(content.music.track !== undefined, ['music', 'track'], 'Pilih lagu.')
  }
  if (content.closing.enabled) {
    required(content.closing.message !== '', ['closing', 'message'], 'Isi pesan penutup.')
  }
})

/**
 * The single entry point for content read from storage. Today only v1 exists; when v2 is
 * introduced, upgrade older versions here so callers always get the current shape.
 */
export function parseStoredContent(raw: unknown): InvitationContent {
  return invitationContentSchema.parse(raw)
}

/** Starting content for a new invitation (M4): required sections empty, optional ones off. */
export function createEmptyContent(): InvitationContent {
  const emptyPartner = { fullName: '' }
  return {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    cover: { title: '' },
    couple: { partners: [emptyPartner, { ...emptyPartner }] },
    words: { ...EMPTY_WORDS },
    events: [],
    countdown: { enabled: false },
    loveStory: { enabled: false, items: [] },
    gallery: { enabled: false, photos: [] },
    gift: { enabled: false, accounts: [] },
    rsvp: { enabled: false, showWishes: false },
    music: { enabled: false },
    closing: { enabled: false, message: '' },
  }
}
