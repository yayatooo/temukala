import { createFileRoute } from '@tanstack/react-router'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import {
  PublicInvitationPage,
  publicInvitationHead,
} from '@/features/invitations/components/public-invitation-page'
import { getPublicInvitation } from '@/features/invitations/invitations.fn'

// Personal link (M8): the same invitation as `/$weddingSlug`, with the guest's name on the
// cover when the key belongs to an active guest of this invitation. Any other key shows the
// general invitation: the page never tells whether a guest exists.
export const Route = createFileRoute('/$weddingSlug_/$guestKey')({
  loader: ({ params }) =>
    getPublicInvitation({ data: { slug: params.weddingSlug, guestKey: params.guestKey } }),
  // Archiving or a new link must apply immediately; caching (D12) is still open.
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => publicInvitationHead(loaderData),
  component: () => <PublicInvitationPage invitation={Route.useLoaderData()} />,
  errorComponent: () => <InvitationStatus state="unavailable" />,
})
