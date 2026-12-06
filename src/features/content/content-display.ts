import type { InvitationContent, OptionalSection } from './content.schema'

/** e.g. "Anin & Adit": nicknames when set, otherwise full names. */
export function getCoupleNames(content: Pick<InvitationContent, 'couple'>) {
  const [first, second] = content.couple.partners
  return `${first.nickname || first.fullName} & ${second.nickname || second.fullName}`
}

/** Indonesian names of the optional sections (admin theme list, later the editor). */
export const SECTION_LABELS: Record<OptionalSection, string> = {
  countdown: 'Hitung mundur',
  loveStory: 'Kisah cinta',
  gallery: 'Galeri',
  gift: 'Hadiah',
  rsvp: 'RSVP',
  music: 'Musik',
  closing: 'Penutup',
}
