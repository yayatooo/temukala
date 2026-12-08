import type { RsvpErrorCode } from '../rsvp.schema'

export const RSVP_ERRORS: Record<RsvpErrorCode, string> = {
  unavailable: 'Konfirmasi kehadiran tidak tersedia untuk tautan ini.',
  rate_limited: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.',
  too_many_attendees: 'Jumlah orang melebihi batas untuk undangan ini.',
}

export const RSVP_UNEXPECTED_ERROR = 'Konfirmasi belum terkirim. Periksa koneksi, lalu coba lagi.'

const number = (value: number) => value.toLocaleString('id-ID')

/** "4 orang" */
export function formatPeople(count: number) {
  return `${number(count)} orang`
}

export { number as formatCount }
