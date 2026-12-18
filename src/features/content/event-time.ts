// Event date/time rules. Times are entered in the event's own time zone; guests may be
// elsewhere, so every display and the countdown use the event's zone, never the device's.
import type { EventTimeZone, InvitationEvent } from './content.schema'

// Indonesia has no daylight saving time, so each zone has a fixed UTC offset.
const UTC_OFFSET: Record<EventTimeZone, string> = {
  'Asia/Jakarta': '+07:00',
  'Asia/Makassar': '+08:00',
  'Asia/Jayapura': '+09:00',
}

export const TIME_ZONE_LABEL: Record<EventTimeZone, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
}

/** The moment the event starts. */
export function getEventStart(event: Pick<InvitationEvent, 'date' | 'startTime' | 'timeZone'>) {
  return new Date(`${event.date}T${event.startTime}:00${UTC_OFFSET[event.timeZone]}`)
}

/** Calendar arithmetic on `YYYY-MM-DD` dates (no time zone involved). */
export function addDays(date: string, days: number) {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

/** The first moment after `date` ends in `timeZone`, i.e. midnight starting the next day. */
export function getEndOfDay(date: string, timeZone: EventTimeZone) {
  return new Date(`${addDays(date, 1)}T00:00:00${UTC_OFFSET[timeZone]}`)
}

/** The last calendar day (in `timeZone`) before `endOfDay`; the inverse of `getEndOfDay`. */
export function getLastDayBefore(endOfDay: Date, timeZone: EventTimeZone) {
  const offsetHours = Number(UTC_OFFSET[timeZone].slice(0, 3))
  const localTime = endOfDay.getTime() + offsetHours * 60 * 60 * 1000 - 1
  return new Date(localTime).toISOString().slice(0, 10)
}

/** e.g. "Sabtu, 14 Februari 2027". */
export function formatEventDate(event: Pick<InvitationEvent, 'date' | 'startTime' | 'timeZone'>) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: event.timeZone,
  }).format(getEventStart(event))
}

/**
 * The month of a `YYYY-MM-DD` date as a wall-calendar page (weeks start on Minggu): its label
 * (e.g. "Februari 2027"), the day to mark, how many days it has, and how many empty cells
 * come before the 1st. Calendar arithmetic only, so no time zone is involved.
 */
export function getCalendarMonth(date: string) {
  const year = Number(date.slice(0, 4))
  const monthIndex = Number(date.slice(5, 7)) - 1
  const firstDay = new Date(Date.UTC(year, monthIndex, 1))
  return {
    label: new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(firstDay),
    day: Number(date.slice(8, 10)),
    // Day 0 of the next month is the last day of this one.
    daysInMonth: new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate(),
    leadingBlanks: firstDay.getUTCDay(),
  }
}

/** e.g. "08.00 – 10.00 WIB" or "19.00 WIB – selesai". */
export function formatEventTime(
  event: Pick<InvitationEvent, 'startTime' | 'endTime' | 'timeZone'>,
) {
  const zone = TIME_ZONE_LABEL[event.timeZone]
  const start = event.startTime.replace(':', '.')
  if (!event.endTime) return `${start} ${zone} – selesai`
  return `${start} – ${event.endTime.replace(':', '.')} ${zone}`
}

/** The main event is the earliest one (countdown, cover date), whatever its list position. */
export function getMainEvent<T extends Pick<InvitationEvent, 'date' | 'startTime' | 'timeZone'>>(
  events: readonly T[],
): T | undefined {
  let main: T | undefined
  for (const event of events) {
    if (!main || getEventStart(event) < getEventStart(main)) main = event
  }
  return main
}

/** The last event by calendar date (then start time): link expiry counts from its date. */
export function getLastEvent<T extends Pick<InvitationEvent, 'date' | 'startTime' | 'timeZone'>>(
  events: readonly T[],
): T | undefined {
  let last: T | undefined
  for (const event of events) {
    const later =
      !last ||
      event.date > last.date ||
      (event.date === last.date && getEventStart(event) > getEventStart(last))
    if (later) last = event
  }
  return last
}

export const LINK_EXPIRY_DAYS = { min: 2, max: 7, default: 7 } as const

/**
 * When guest links stop working: the end of the day (in the last event's time zone) that is
 * `days` after the last event's date. Null when there are no events yet.
 */
export function getLinkExpiresAt(
  events: readonly Pick<InvitationEvent, 'date' | 'startTime' | 'timeZone'>[],
  days: number,
): Date | null {
  const last = getLastEvent(events)
  if (!last) return null
  return getEndOfDay(addDays(last.date, days), last.timeZone)
}

export type TimeLeft = { days: number; hours: number; minutes: number; seconds: number }

/** Time left until `target`, or null once it has passed. */
export function getTimeLeft(target: Date, now: Date): TimeLeft | null {
  const totalSeconds = Math.floor((target.getTime() - now.getTime()) / 1000)
  if (totalSeconds <= 0) return null
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  }
}
