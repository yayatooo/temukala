import { createFileRoute } from '@tanstack/react-router'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import {
  PublicInvitationPage,
  publicInvitationHead,
} from '@/features/invitations/components/public-invitation-page'
import { getPublicInvitation } from '@/features/invitations/invitations.fn'
import { getSiteUrl } from '@/features/landing/landing.fn'
import { RsvpPersonalLinkNote } from '@/features/rsvp/components/rsvp-form'
import { WishesSection } from '@/features/wishes/components/wishes-section'
import { listWishesFn } from '@/features/wishes/wishes.fn'

// Public invitation. Availability is decided on the server by the single eligibility
// function; this route only renders what it is given (ADR: public invitation availability).
export const Route = createFileRoute('/$weddingSlug')({
  loader: async ({ params }) => {
    // Wishes come with the page; "unavailable" simply means the section is not shown.
    const [invitation, wishes, site] = await Promise.all([
      getPublicInvitation({ data: { slug: params.weddingSlug } }),
      listWishesFn({ data: { slug: params.weddingSlug } }),
      getSiteUrl(),
    ])
    return { invitation, wishes, siteUrl: site.siteUrl }
  },
  // Expiry and suspension must apply immediately (AC-10); caching (D12) is still open.
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData, params }) =>
    publicInvitationHead(
      loaderData?.invitation,
      loaderData ? { siteUrl: loaderData.siteUrl, slug: params.weddingSlug } : undefined,
    ),
  component: GeneralInvitationPage,
  // A server error must not show the framework's English error page to guests.
  errorComponent: () => <InvitationStatus state="unavailable" />,
})

function GeneralInvitationPage() {
  const { invitation, wishes } = Route.useLoaderData()
  const { weddingSlug } = Route.useParams()
  return (
    <PublicInvitationPage
      invitation={invitation}
      slots={{
        // The general link cannot answer the RSVP: only personal links can (M9).
        rsvp: <RsvpPersonalLinkNote />,
        // Rate-limited list (D12): the form stays, the list asks to come back.
        wishes:
          wishes.ok || wishes.code === 'rate_limited' ? (
            <WishesSection slug={weddingSlug} guest={null} initial={wishes.ok ? wishes : null} />
          ) : null,
      }}
    />
  )
}
