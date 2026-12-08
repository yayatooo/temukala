import type { WishErrorCode } from '../wishes.schema'

export const WISH_ERRORS: Record<WishErrorCode, string> = {
  unavailable: 'Ucapan tidak dapat dikirim untuk undangan ini.',
  rate_limited: 'Terlalu banyak ucapan terkirim. Coba lagi sebentar lagi.',
  limit_reached: 'Undangan ini sudah menerima ucapan sebanyak batas maksimal.',
  not_found: 'Ucapan tidak ditemukan. Muat ulang halaman, lalu coba lagi.',
}

export const WISH_UNEXPECTED_ERROR = 'Ucapan belum terkirim. Periksa koneksi, lalu coba lagi.'
