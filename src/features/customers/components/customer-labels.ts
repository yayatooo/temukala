// Indonesian labels for the admin customer screens (types come from the server functions).
import type { createCustomerFn, getCustomerFn } from '../customers.fn'

export type Customer = NonNullable<Awaited<ReturnType<typeof getCustomerFn>>>
export type CustomerInvitation = NonNullable<Customer['invitation']>
export type AdminActionErrorCode = Extract<
  Awaited<ReturnType<typeof createCustomerFn>>,
  { ok: false }
>['code']

type Tone = 'default' | 'secondary' | 'muted' | 'destructive'

export const CUSTOMER_STATUS: Record<Customer['status'], { label: string; tone: Tone }> = {
  invited: { label: 'Belum aktivasi', tone: 'muted' },
  active: { label: 'Aktif', tone: 'secondary' },
  suspended: { label: 'Ditangguhkan', tone: 'destructive' },
}

/** What guests currently see, as decided by the eligibility function. */
export const INVITATION_STATE: Record<
  CustomerInvitation['state'],
  { label: string; tone: Tone; hint: string }
> = {
  live: { label: 'Tayang', tone: 'default', hint: 'Tamu dapat membuka undangan.' },
  draft: { label: 'Draf', tone: 'muted', hint: 'Belum diterbitkan oleh customer.' },
  suspended: {
    label: 'Ditangguhkan',
    tone: 'destructive',
    hint: 'Undangan ditangguhkan admin. Tamu tidak dapat membukanya.',
  },
  owner_suspended: {
    label: 'Akun ditangguhkan',
    tone: 'destructive',
    hint: 'Akun customer ditangguhkan, sehingga undangan tidak tampil.',
  },
  access_ended: {
    label: 'Akses berakhir',
    tone: 'muted',
    hint: 'Masa akses pilot sudah berakhir. Perpanjang untuk menayangkan kembali.',
  },
  link_ended: {
    label: 'Berakhir',
    tone: 'muted',
    hint: 'Masa berlaku tautan setelah acara sudah lewat.',
  },
}

export const ACTION_ERRORS: Record<AdminActionErrorCode, string> = {
  not_found: 'Data tidak ditemukan. Muat ulang halaman.',
  email_onboarded:
    'Customer dengan email ini sudah punya undangan. Buka detail customer untuk membuat tautan baru.',
  email_admin: 'Email ini dipakai akun admin.',
  email_banned: 'Customer ini sedang ditangguhkan. Aktifkan dulu dari detail customer.',
  email_activated:
    'Customer ini sudah aktivasi akun tetapi belum punya undangan. Hubungi developer untuk dicek.',
  onboarding_in_progress: 'Onboarding customer ini baru saja diproses. Muat ulang halaman.',
  slug_taken: 'Alamat undangan ini sudah dipakai.',
  slug_invalid: 'Alamat undangan tidak valid.',
  theme_unavailable: 'Tema tidak tersedia.',
  access_date_past: 'Tanggal harus hari ini atau setelahnya.',
  suspended: 'Akun sedang ditangguhkan. Aktifkan dulu.',
  owner_has_invitation: 'Customer ini sudah memiliki undangan.',
  link_expiry_invalid: 'Masa berlaku tautan tidak valid.',
  not_publishable: 'Konten undangan belum lengkap.',
  access_ended: 'Masa akses sudah berakhir.',
  link_ended: 'Masa berlaku tautan sudah berakhir.',
  draft_conflict: 'Draf sudah diubah dari perangkat lain.',
  media_invalid: 'Media tidak dapat dipakai.',
  slug_locked: 'Alamat undangan tidak bisa diubah setelah terbit.',
  confirmation_mismatch: 'Alamat yang diketik tidak sama dengan alamat undangan ini.',
}

export const UNEXPECTED_ERROR = 'Terjadi kesalahan. Coba lagi beberapa saat lagi.'

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})
const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
})

/** e.g. "6 Des 2026" (WIB). */
export function formatDate(date: Date) {
  return dateFormat.format(date)
}

/** e.g. "6 Des 2026, 14.30" (WIB). */
export function formatDateTime(date: Date) {
  return dateTimeFormat.format(date)
}

/** `YYYY-MM-DD` (a calendar day, no time zone) → "31 Mar 2027". */
export function formatDay(day: string) {
  return formatDate(new Date(`${day}T12:00:00+07:00`))
}

/** "Tanpa batas" or "s.d. 31 Mar 2027". */
export function formatAccess(accessEndsOn: string) {
  return accessEndsOn ? `s.d. ${formatDay(accessEndsOn)}` : 'Tanpa batas'
}

/** Shown when creating a customer fails unexpectedly: the account may already exist. */
export const CREATE_UNEXPECTED_ERROR =
  'Terjadi kesalahan. Customer mungkin sudah dibuat: periksa daftar customer sebelum mencoba lagi.'

const isoDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })

/** Today's date in WIB as `YYYY-MM-DD` (the earliest allowed access end). */
export function todayInJakarta(now = new Date()) {
  return isoDayFormat.format(now)
}
