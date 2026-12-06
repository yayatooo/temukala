import type { InvitationContent } from './content.schema'

/** e.g. "Anin & Adit": nicknames when set, otherwise full names. */
export function getCoupleNames(content: Pick<InvitationContent, 'couple'>) {
  const [first, second] = content.couple.partners
  return `${first.nickname || first.fullName} & ${second.nickname || second.fullName}`
}
