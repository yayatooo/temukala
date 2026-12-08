import { GUEST_LIMITS, type GuestErrorCode } from '../guests.schema'

export const GUEST_ERRORS: Record<GuestErrorCode, string> = {
  no_invitation: 'Undangan Anda belum tersedia. Hubungi admin Temukala.',
  not_found: 'Tamu tidak ditemukan. Muat ulang halaman, lalu coba lagi.',
  limit_reached: `Daftar tamu sudah mencapai batas ${GUEST_LIMITS.perInvitation.toLocaleString('id-ID')} tamu.`,
  not_archived: 'Arsipkan tamu ini terlebih dahulu sebelum menghapusnya.',
  below_rsvp:
    'Tamu ini sudah mengonfirmasi lebih banyak orang. Pilih jumlah maksimal yang sama atau lebih besar.',
  has_responses:
    'Tamu ini sudah mengirim konfirmasi kehadiran atau ucapan, jadi tidak bisa dihapus. Biarkan di Arsip.',
}

export const GUEST_UNEXPECTED_ERROR = 'Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi.'
