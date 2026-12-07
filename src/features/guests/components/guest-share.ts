import { buildGuestKey } from '../guests.schema'

/** The guest's personal link, e.g. `https://…/anin-adit/budi-santoso-k7fq2xp9m3`. */
export function guestLink(invitationUrl: string, guest: { name: string; publicId: string }) {
  return `${invitationUrl}/${buildGuestKey(guest.name, guest.publicId)}`
}

/** The personal message prefilled in WhatsApp. The customer can still edit it there. */
export function whatsAppMessage(input: { guestName: string; link: string; coupleNames: string }) {
  return [
    'Kepada Yth.',
    input.guestName,
    '',
    'Tanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di acara pernikahan kami.',
    '',
    'Informasi lengkap acara dapat dilihat di:',
    input.link,
    '',
    'Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.',
    '',
    'Terima kasih.',
    input.coupleNames,
  ].join('\n')
}

/**
 * Opens WhatsApp with the message; the customer picks the contact there (no phone numbers are
 * stored). Opening WhatsApp does not mean the message was sent or read (PRD §9).
 */
export function whatsAppUrl(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}
