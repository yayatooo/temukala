import { describe, expect, it } from 'vitest'
import {
  formatEventDate,
  formatEventTime,
  getCalendarMonth,
  getEndOfDay,
  getEventStart,
  getLastDayBefore,
  getLastEvent,
  getLinkExpiresAt,
  getMainEvent,
  getTimeLeft,
} from './event-time'

describe('event time', () => {
  it('reads the start time in the event zone (WIB, WITA, WIT), not the device zone', () => {
    const at = (timeZone: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura') =>
      getEventStart({ date: '2027-02-14', startTime: '08:00', timeZone }).toISOString()
    expect(at('Asia/Jakarta')).toBe('2027-02-14T01:00:00.000Z')
    expect(at('Asia/Makassar')).toBe('2027-02-14T00:00:00.000Z')
    expect(at('Asia/Jayapura')).toBe('2027-02-13T23:00:00.000Z')
  })

  it('formats the date in Indonesian in the event zone, even near midnight', () => {
    expect(
      formatEventDate({ date: '2027-02-14', startTime: '08:00', timeZone: 'Asia/Jakarta' }),
    ).toBe('Minggu, 14 Februari 2027')
    expect(
      formatEventDate({ date: '2027-02-14', startTime: '00:30', timeZone: 'Asia/Jayapura' }),
    ).toBe('Minggu, 14 Februari 2027')
  })

  it('lays out the event month as a calendar page starting on Minggu', () => {
    expect(getCalendarMonth('2027-02-14')).toEqual({
      label: 'Februari 2027',
      day: 14,
      daysInMonth: 28,
      leadingBlanks: 1, // 1 February 2027 is a Monday
    })
    // Leap year, and a month whose 1st is a Sunday (no empty cells).
    expect(getCalendarMonth('2028-02-29')).toMatchObject({ day: 29, daysInMonth: 29 })
    expect(getCalendarMonth('2027-08-17')).toMatchObject({ daysInMonth: 31, leadingBlanks: 0 })
  })

  it('formats the time range with the zone label', () => {
    expect(
      formatEventTime({ startTime: '08:00', endTime: '10:00', timeZone: 'Asia/Jakarta' }),
    ).toBe('08.00 – 10.00 WIB')
    expect(formatEventTime({ startTime: '19:00', timeZone: 'Asia/Makassar' })).toBe(
      '19.00 WITA – selesai',
    )
  })

  it('takes the earliest event as the main one, whatever its position or zone', () => {
    const reception = { date: '2027-02-14', startTime: '11:00', timeZone: 'Asia/Jakarta' } as const
    const ceremony = { date: '2027-02-14', startTime: '09:30', timeZone: 'Asia/Makassar' } as const
    expect(getMainEvent([reception, ceremony])).toBe(ceremony)
    expect(getMainEvent([])).toBeUndefined()
  })

  it('expires guest links at the end of the chosen day after the last event, in its zone', () => {
    const ceremony = { date: '2027-02-14', startTime: '08:00', timeZone: 'Asia/Jakarta' } as const
    const reception = { date: '2027-02-15', startTime: '19:00', timeZone: 'Asia/Jakarta' } as const
    expect(getLastEvent([reception, ceremony])).toBe(reception)
    // 2 days after 15 Feb → usable through 17 Feb, ends at 18 Feb 00:00 WIB (17 Feb 17:00 UTC).
    expect(getLinkExpiresAt([ceremony, reception], 2)?.toISOString()).toBe(
      '2027-02-17T17:00:00.000Z',
    )
    expect(getLinkExpiresAt([ceremony, reception], 7)?.toISOString()).toBe(
      '2027-02-22T17:00:00.000Z',
    )
    expect(getLinkExpiresAt([], 7)).toBeNull()
  })

  it('converts a last day to its end in a zone and back', () => {
    const end = getEndOfDay('2027-03-31', 'Asia/Makassar')
    expect(end.toISOString()).toBe('2027-03-31T16:00:00.000Z')
    expect(getLastDayBefore(end, 'Asia/Makassar')).toBe('2027-03-31')
  })

  it('handles month and year boundaries', () => {
    const yearEnd = {
      date: '2027-12-30',
      startTime: '10:00',
      timeZone: 'Asia/Jakarta',
    } as const
    // Usable through 6 Jan 2028, ends 7 Jan 00:00 WIB.
    expect(getLinkExpiresAt([yearEnd], 7)?.toISOString()).toBe('2028-01-06T17:00:00.000Z')
  })

  it('takes the last event by local date, even if it starts earlier in UTC (mixed zones)', () => {
    const laterDateInWit = {
      date: '2027-02-15',
      startTime: '00:30',
      timeZone: 'Asia/Jayapura',
    } as const
    const lateNightInWib = {
      date: '2027-02-14',
      startTime: '23:00',
      timeZone: 'Asia/Jakarta',
    } as const
    expect(getLastEvent([laterDateInWit, lateNightInWib])).toBe(laterDateInWit)
  })

  it('counts down to the start and stops once it has passed', () => {
    const start = new Date('2027-02-14T01:00:00.000Z')
    expect(getTimeLeft(start, new Date('2027-02-12T23:58:59.000Z'))).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
    })
    expect(getTimeLeft(start, start)).toBeNull()
    expect(getTimeLeft(start, new Date('2027-02-14T02:00:00.000Z'))).toBeNull()
  })
})
