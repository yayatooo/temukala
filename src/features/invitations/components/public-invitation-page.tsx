import { getCoupleNames } from '@/features/content/content-display'
import { formatEventDate, getMainEvent } from '@/features/content/event-time'
import { findTheme } from '@/themes/registry'
import type { ThemeProps } from '@/themes/types'
import type { getPublicInvitation } from '../invitations.fn'
import { InvitationStatus } from './invitation-status'

export type PublicInvitationResult = Awaited<ReturnType<typeof getPublicInvitation>>

/**
 * Page metadata for `/$weddingSlug` and `/$weddingSlug/$guestKey`: couple names and the date
 * only, never a guest name (brand §08), so a shared preview is the same for every guest.
 */
export function publicInvitationHead(invitation: PublicInvitationResult | undefined) {
  const meta = [{ name: 'robots', content: 'noindex, nofollow' }]
  if (invitation?.state !== 'available') {
    return { meta: [...meta, { title: 'Undangan · Temukala' }] }
  }
  const title = `Undangan Pernikahan ${getCoupleNames(invitation.content)}`
  const mainEvent = getMainEvent(invitation.content.events)
  const description = mainEvent ? formatEventDate(mainEvent) : 'Undangan pernikahan'
  return {
    meta: [
      ...meta,
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'id_ID' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
    ],
  }
}

/** Renders what the server decided: the theme (with the guest's name if any) or a status page. */
export function PublicInvitationPage({
  invitation,
  slots,
}: {
  invitation: PublicInvitationResult
  /** RSVP (M9) and later wishes, composed by the route. */
  slots?: ThemeProps['slots']
}) {
  if (invitation.state !== 'available') return <InvitationStatus state={invitation.state} />
  const theme = findTheme(invitation.themeId)
  if (!theme) return <InvitationStatus state="unavailable" />
  return (
    <theme.Component
      content={invitation.content}
      media={invitation.media}
      guest={invitation.guest ?? undefined}
      slots={slots}
    />
  )
}
