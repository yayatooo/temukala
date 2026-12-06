import { createFileRoute } from '@tanstack/react-router'
import { getCoupleNames } from '@/features/content/content-display'
import { formatEventDate, getMainEvent } from '@/features/content/event-time'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import { getPublicInvitation } from '@/features/invitations/invitations.fn'
import { findTheme } from '@/themes/registry'

// Public invitation. Availability is decided on the server by the single eligibility
// function; this route only renders what it is given (ADR: public invitation availability).
export const Route = createFileRoute('/$weddingSlug')({
  loader: ({ params }) => getPublicInvitation({ data: { slug: params.weddingSlug } }),
  // Expiry and suspension must apply immediately (AC-10); caching (D12) is still open.
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => {
    const meta = [{ name: 'robots', content: 'noindex, nofollow' }]
    if (loaderData?.state !== 'available') {
      return { meta: [...meta, { title: 'Undangan · Temukala' }] }
    }
    // Couple names and the date only; never a guest name (brand §08).
    const title = `Undangan Pernikahan ${getCoupleNames(loaderData.content)}`
    const mainEvent = getMainEvent(loaderData.content.events)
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
  },
  component: PublicInvitationPage,
  // A server error must not show the framework's English error page to guests.
  errorComponent: () => <InvitationStatus state="unavailable" />,
})

function PublicInvitationPage() {
  const invitation = Route.useLoaderData()
  if (invitation.state !== 'available') return <InvitationStatus state={invitation.state} />

  const theme = findTheme(invitation.themeId)
  if (!theme) return <InvitationStatus state="unavailable" />
  // Media (photos, music) are resolved from R2 in M6; until then themes skip them.
  return <theme.Component content={invitation.content} media={{}} />
}
