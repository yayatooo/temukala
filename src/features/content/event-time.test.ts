import { describe, expect, it } from 'vitest'
import {
  formatEventDate,
  formatEventTime,
  getEventStart,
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
