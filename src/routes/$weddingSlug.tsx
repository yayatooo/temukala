import { createFileRoute } from '@tanstack/react-router'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import {
  PublicInvitationPage,
  publicInvitationHead,
} from '@/features/invitations/components/public-invitation-page'
import { getPublicInvitation } from '@/features/invitations/invitations.fn'

// Public invitation. Availability is decided on the server by the single eligibility
// function; this route only renders what it is given (ADR: public invitation availability).
export const Route = createFileRoute('/$weddingSlug')({
  loader: ({ params }) => getPublicInvitation({ data: { slug: params.weddingSlug } }),
  // Expiry and suspension must apply immediately (AC-10); caching (D12) is still open.
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => publicInvitationHead(loaderData),
  component: () => <PublicInvitationPage invitation={Route.useLoaderData()} />,
  // A server error must not show the framework's English error page to guests.
  errorComponent: () => <InvitationStatus state="unavailable" />,
})
