import { describe, expect, it } from 'vitest'
import { rsvpAnswerSchema, summarizeRsvp } from './rsvp.schema'

describe('RSVP answer', () => {
  it('attending needs 1 to 10 people; not attending needs no number', () => {
    expect(rsvpAnswerSchema.safeParse({ attending: true, attendees: 1 }).success).toBe(true)
    expect(rsvpAnswerSchema.safeParse({ attending: true, attendees: 10 }).success).toBe(true)
    expect(rsvpAnswerSchema.safeParse({ attending: true, attendees: 0 }).success).toBe(false)
    expect(rsvpAnswerSchema.safeParse({ attending: true, attendees: 11 }).success).toBe(false)
    expect(rsvpAnswerSchema.safeParse({ attending: true }).success).toBe(false)
    expect(rsvpAnswerSchema.parse({ attending: false, attendees: 5 })).toEqual({ attending: false })
  })
})

describe('RSVP summary', () => {
  it('counts guests and people separately and skips archived guests', () => {
    const active = null
    expect(
      summarizeRsvp([
        { archivedAt: active, rsvp: { attending: true, attendees: 3 } },
        { archivedAt: active, rsvp: { attending: true, attendees: 1 } },
        { archivedAt: active, rsvp: { attending: false, attendees: 0 } },
        { archivedAt: active, rsvp: null },
        { archivedAt: new Date('2027-01-01T00:00:00Z'), rsvp: { attending: true, attendees: 5 } },
      ]),
    ).toEqual({ guests: 4, pending: 1, attending: 2, attendingPeople: 4, declined: 1 })
  })
})
