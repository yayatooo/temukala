// Landing and theme catalog (M12): marketing copy and the pilot contact. Marketing voice uses
// "kamu" lightly (brand §07). No promise of general access: accounts are created by the admin.

/**
 * The pilot admin's WhatsApp number, international format without "+" (e.g. 6281234567890).
 * Empty: the "Tanya via WhatsApp" links are hidden.
 */
export const PILOT_WHATSAPP_NUMBER = ''

const PILOT_MESSAGE = 'Halo Temukala, saya ingin ikut pilot undangan pernikahan digital.'

/** The pilot contact link, or null while no number is set. */
export function pilotWhatsAppUrl() {
  if (!PILOT_WHATSAPP_NUMBER) return null
  return `https://wa.me/${PILOT_WHATSAPP_NUMBER}?text=${encodeURIComponent(PILOT_MESSAGE)}`
}

export const SITE_DESCRIPTION =
  'Undangan pernikahan digital dengan tautan personal untuk setiap tamu, konfirmasi kehadiran, dan ucapan dalam satu tempat.'

export const HOW_IT_WORKS = [
  {
    title: 'Akunmu disiapkan',
    body: 'Selama pilot, akun disiapkan oleh tim Temukala. Kamu tinggal mengatur kata sandi dari tautan aktivasi.',
  },
  {
    title: 'Isi undangan & pilih tema',
    body: 'Lengkapi nama, acara, foto, dan kata-kata dengan bahasamu sendiri, lalu lihat pratinjaunya.',
  },
  {
    title: 'Bagikan ke tamu',
    body: 'Kirim tautan personal lewat WhatsApp atau Instagram, lalu pantau kehadiran dan ucapan dari dashboard.',
  },
] as const

/** The core of the product, shown together with the sample message. */
export const SHARING_FEATURES = [
  {
    title: 'Tautan personal',
    body: 'Setiap tamu menerima tautan dengan namanya di sampul undangan.',
  },
  {
    title: 'Bagikan dengan mudah',
    body: 'Pesan siap kirim lewat WhatsApp, Instagram, atau aplikasi lain.',
  },
] as const

export const FEATURES = [
  {
    icon: 'rsvp',
    title: 'Konfirmasi kehadiran',
    body: 'Tamu menjawab tanpa akun, lengkap dengan jumlah orang yang hadir.',
  },
  {
    icon: 'wishes',
    title: 'Ucapan & doa',
    body: 'Ucapan tamu tampil di undangan, dan kamu bisa menyembunyikan yang tidak diinginkan.',
  },
  {
    icon: 'gallery',
    title: 'Musik & galeri',
    body: 'Lagu latar dan foto-foto terbaik kalian, ringan dibuka di ponsel.',
  },
  {
    icon: 'words',
    title: 'Kata-katamu sendiri',
    body: 'Template salam pembuka untuk mempelai atau orang tua, tinggal disesuaikan.',
  },
] as const

export type FeatureIcon = (typeof FEATURES)[number]['icon']

export const FAQS = [
  {
    question: 'Apakah tamu perlu membuat akun?',
    answer:
      'Tidak. Tamu cukup membuka tautan undangan untuk melihat acara, mengirim konfirmasi kehadiran, dan menulis ucapan.',
  },
  {
    question: 'Bagaimana cara ikut pilot?',
    answer:
      'Selama pilot, akun disiapkan oleh tim Temukala. Setelah itu kamu menerima tautan untuk mengatur kata sandi.',
  },
  {
    question: 'Bisakah orang tua mempelai punya undangan sendiri?',
    answer:
      'Bisa. Orang tua mendapat akun sendiri dengan tema, kata-kata, dan daftar tamu yang terpisah.',
  },
  {
    question: 'Sampai kapan undangan bisa dibuka?',
    answer:
      'Sampai 2–7 hari setelah acara terakhir, sesuai pilihanmu. Setelah itu tamu melihat ucapan terima kasih.',
  },
  {
    question: 'Apakah ada biaya?',
    answer: 'Selama masa pilot, peserta pilot tidak dikenai biaya.',
  },
] as const
