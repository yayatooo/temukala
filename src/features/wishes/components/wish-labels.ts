import type { WishErrorCode } from '../wishes.schema'

export const WISH_ERRORS: Record<WishErrorCode, string> = {
  unavailable: 'Ucapan tidak dapat dikirim untuk undangan ini.',
  rate_limited: 'Terlalu banyak ucapan dalam waktu singkat. Tunggu sebentar, lalu kirim kembali.',
  limit_reached: 'Ucapan untuk undangan ini sudah mencapai batas.',
  not_found: 'Ucapan tidak ditemukan. Muat ulang halaman, lalu coba lagi.',
}

/** The customer shows a hidden wish again while the visible ones are at the cap. */
export const WISH_SHOW_LIMIT_ERROR =
  'Ucapan yang tampil sudah mencapai batas. Sembunyikan ucapan lain dulu, lalu coba lagi.'

export const WISH_TOGGLE_ERROR = 'Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi.'

export const WISH_UNEXPECTED_ERROR = 'Ucapan belum terkirim. Periksa koneksi, lalu coba lagi.'
