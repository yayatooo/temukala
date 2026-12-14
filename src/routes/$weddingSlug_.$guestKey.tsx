import { createFileRoute } from '@tanstack/react-router'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import {
  PublicInvitationPage,
  publicInvitationHead,
} from '@/features/invitations/components/public-invitation-page'
import { getPublicInvitation } from '@/features/invitations/invitations.fn'
import { getSiteUrl } from '@/features/landing/landing.fn'
import { RsvpForm, RsvpPersonalLinkNote } from '@/features/rsvp/components/rsvp-form'
import { WishesSection } from '@/features/wishes/components/wishes-section'
import { listWishesFn } from '@/features/wishes/wishes.fn'

// Personal link (M8): the same invitation as `/$weddingSlug`, with the guest's name on the
// cover when the key belongs to an active guest of this invitation. Any other key shows the
// general invitation: the page never tells whether a guest exists.
export const Route = createFileRoute('/$weddingSlug_/$guestKey')({
  loader: async ({ params }) => {
    const [invitation, wishes, site] = await Promise.all([
      getPublicInvitation({ data: { slug: params.weddingSlug, guestKey: params.guestKey } }),
      listWishesFn({ data: { slug: params.weddingSlug } }),
      getSiteUrl(),
    ])
    return { invitation, wishes, siteUrl: site.siteUrl }
  },
  // Archiving or a new link must apply immediately; caching (D12) is still open.
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData, params }) =>
    publicInvitationHead(
      loaderData?.invitation,
      loaderData ? { siteUrl: loaderData.siteUrl, slug: params.weddingSlug } : undefined,
    ),
  component: PersonalInvitationPage,
  errorComponent: () => <InvitationStatus state="unavailable" />,
})

function PersonalInvitationPage() {
  const { invitation, wishes } = Route.useLoaderData()
  const { weddingSlug, guestKey } = Route.useParams()
  const guest = invitation.state === 'available' ? invitation.guest : null
  return (
    <PublicInvitationPage
      invitation={invitation}
      slots={{
        // A key that is not (or no longer) a guest of this invitation gets the general note.
        rsvp: guest ? (
          <RsvpForm
            slug={weddingSlug}
            guestKey={guestKey}
            maxAttendees={guest.maxAttendees}
            answer={guest.rsvp}
          />
        ) : (
          <RsvpPersonalLinkNote />
        ),
        // An unknown key sends wishes like the general link (typed name).
        // Rate-limited list (D12): the form stays, the list asks to come back.
        wishes:
          wishes.ok || wishes.code === 'rate_limited' ? (
            <WishesSection
              slug={weddingSlug}
              guest={
                guest
                  ? {
                      displayName: guest.displayName,
                      guestKey,
                      message: guest.wish?.message ?? null,
                    }
                  : null
              }
              initial={wishes.ok ? wishes : null}
            />
          ) : null,
      }}
    />
  )
}
