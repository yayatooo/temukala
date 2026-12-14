import { getCoupleNames } from '@/features/content/content-display'
import { formatEventDate, getMainEvent } from '@/features/content/event-time'
import { themeFontPreloadLinks } from '@/themes/font-preload'
import { findTheme } from '@/themes/registry'
import type { ThemeProps } from '@/themes/types'
import type { getPublicInvitation } from '../invitations.fn'
import { InvitationStatus } from './invitation-status'

export type PublicInvitationResult = Awaited<ReturnType<typeof getPublicInvitation>>

/**
 * Page metadata for `/$weddingSlug` and `/$weddingSlug/$guestKey`: couple names and the date
 * only, never a guest name (brand §08), so a shared preview is the same for every guest. The
 * preview links the general address (never a guest key) with the brand image; messaging apps
 * need absolute URLs.
 */
export function publicInvitationHead(
  invitation: PublicInvitationResult | undefined,
  site: { siteUrl: string; slug: string } | undefined,
) {
  const meta = [{ name: 'robots', content: 'noindex, nofollow' }]
  if (invitation?.state !== 'available') {
    return { meta: [...meta, { title: 'Undangan · Temukala' }] }
  }
  const title = `Undangan Pernikahan ${getCoupleNames(invitation.content)}`
  const links = themeFontPreloadLinks(invitation.themeId)
  const mainEvent = getMainEvent(invitation.content.events)
  const description = mainEvent ? formatEventDate(mainEvent) : 'Undangan pernikahan'
  return {
    meta: [
      ...meta,
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'id_ID' },
      { property: 'og:site_name', content: 'Temukala' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      ...(site
        ? [
            { property: 'og:url', content: `${site.siteUrl}/${site.slug}` },
            { property: 'og:image', content: `${site.siteUrl}/og-brand.png` },
            { property: 'og:image:width', content: '1200' },
            { property: 'og:image:height', content: '630' },
            { property: 'og:image:alt', content: 'Temukala — Setiap temu, punya cerita.' },
            { name: 'twitter:card', content: 'summary_large_image' },
          ]
        : []),
    ],
    links,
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
