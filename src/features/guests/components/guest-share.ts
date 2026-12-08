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

export async function copyText(text: string, messages: { success: string; failure: string }) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(messages.success)
  } catch {
    toast.error(messages.failure)
  }
}

/**
 * The device's share sheet (Instagram, Telegram, …). Instagram has no link that opens a DM with
 * text, so this is the way there. Browsers without a share sheet (e.g. Firefox on desktop) copy
 * the message to paste in the app instead.
 */
export async function shareElsewhere(message: string) {
  if (typeof navigator.share !== 'function') {
    await copyText(message, {
      success: 'Pesan disalin. Tempel di Instagram atau aplikasi lain.',
      failure: 'Gagal menyalin pesan. Coba lagi, atau bagikan lewat WhatsApp.',
    })
    return
  }
  try {
    // Text only: some apps drop the text when a separate url is given; the link is in the text.
    await navigator.share({ text: message })
  } catch (error) {
    // Closing the share sheet is not an error.
    if (error instanceof DOMException && error.name === 'AbortError') return
    // Copying here would usually be refused too (no longer inside the tap), so point the way.
    toast.error('Menu bagikan tidak bisa dibuka. Pilih “Salin pesan”, lalu tempel di Instagram.')
  }
}
