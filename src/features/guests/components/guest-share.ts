import { toast } from 'sonner'
import { buildGuestKey } from '../guests.schema'

/** The guest's personal link, e.g. `https://…/anin-adit/budi-santoso-k7fq2xp9m3`. */
export function guestLink(invitationUrl: string, guest: { name: string; publicId: string }) {
  return `${invitationUrl}/${buildGuestKey(guest.name, guest.publicId)}`
}

/**
 * Opens WhatsApp with the message; the customer picks the contact there (no phone numbers are
 * stored). Opening WhatsApp does not mean the message was sent or read (PRD §9).
 */
export function whatsAppUrl(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

export async function copyText(text: string, success: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(success)
  } catch {
    toast.error('Gagal menyalin. Salin secara manual.')
  }
}

/**
 * The phone's share sheet (Instagram, Telegram, …). Instagram has no link that opens a DM with
 * text, so this is the way there. Where the browser has no share sheet (most desktops), the
 * message is copied to paste in the app instead.
 */
export async function shareElsewhere(message: string) {
  if (typeof navigator.share !== 'function') {
    await copyText(message, 'Pesan disalin. Tempel di Instagram atau aplikasi lain.')
    return
  }
  try {
    // Text only: some apps drop the text when a separate url is given; the link is in the text.
    await navigator.share({ text: message })
  } catch (error) {
    // Closing the share sheet is not an error.
    if (error instanceof DOMException && error.name === 'AbortError') return
    await copyText(message, 'Pesan disalin. Tempel di Instagram atau aplikasi lain.')
  }
}
