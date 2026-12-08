// RSVP rules shared by the public form, the server, and the customer's monitoring (M9).
import { z } from 'zod'

export const RSVP_LIMITS = {
  /** Highest "Jumlah orang maksimal" a customer can give one guest. */
  maxAttendees: 10,
  defaultMaxAttendees: 2,
} as const

export const maxAttendeesSchema = z
  .number()
  .int()
  .min(1, 'Minimal 1 orang.')
  .max(RSVP_LIMITS.maxAttendees, `Maksimal ${RSVP_LIMITS.maxAttendees} orang.`)

/** What a guest answers. Not attending means nobody comes, so there is no number. */
export const rsvpAnswerSchema = z.discriminatedUnion('attending', [
  z.object({ attending: z.literal(true), attendees: maxAttendeesSchema }),
  z.object({ attending: z.literal(false) }),
])
export type RsvpAnswerInput = z.infer<typeof rsvpAnswerSchema>

/** The public submission: which personal link, and the answer. */
export const submitRsvpSchema = z.object({
  slug: z.string().min(1).max(100),
  guestKey: z.string().min(1).max(200),
  answer: rsvpAnswerSchema,
})

/** A stored answer as the guest page and the customer see it. */
export type RsvpAnswer = { attending: boolean; attendees: number }

export type RsvpErrorCode = 'unavailable' | 'rate_limited' | 'too_many_attendees'

/** "1.000" */
export function formatCount(value: number) {
  return value.toLocaleString('id-ID')
}

/** "4 orang" */
export function formatPeople(count: number) {
  return `${formatCount(count)} orang`
}

export const RSVP_STATUSES = ['pending', 'attending', 'declined'] as const
export const rsvpStatusSchema = z.enum(RSVP_STATUSES)
export type RsvpStatus = z.infer<typeof rsvpStatusSchema>

/** Shown to the customer (guest page filter and badges, summary). */
export const RSVP_STATUS_LABELS: Record<RsvpStatus, string> = {
  pending: 'Belum menjawab',
  attending: 'Hadir',
  declined: 'Tidak hadir',
}

export function rsvpStatus(answer: RsvpAnswer | null): RsvpStatus {
  if (!answer) return 'pending'
  return answer.attending ? 'attending' : 'declined'
}

/**
 * The customer's RSVP summary (PRD §9: registered guests and confirmed people are counted
 * separately). Archived guests are left out.
 */
export function summarizeRsvp(guests: { archivedAt: Date | null; rsvp: RsvpAnswer | null }[]) {
  const summary = { guests: 0, pending: 0, attending: 0, attendingPeople: 0, declined: 0 }
  for (const guest of guests) {
    if (guest.archivedAt) continue
    summary.guests += 1
    const status = rsvpStatus(guest.rsvp)
    if (status === 'pending') summary.pending += 1
    if (status === 'declined') summary.declined += 1
    if (status === 'attending') {
      summary.attending += 1
      summary.attendingPeople += guest.rsvp?.attendees ?? 0
    }
  }
  return summary
}
export type RsvpSummary = ReturnType<typeof summarizeRsvp>
