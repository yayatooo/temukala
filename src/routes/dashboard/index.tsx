import { createFileRoute, Link } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { getGuestSummaryFn } from '@/features/guests/guests.fn'
import { InvitationOverview } from '@/features/invitations/components/invitation-overview'
import { getEditorStateFn } from '@/features/invitations/invitations.fn'
import { RsvpSummaryCards } from '@/features/rsvp/components/rsvp-summary'
import { listOwnWishesFn } from '@/features/wishes/wishes.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/')({
  loader: async () => {
    const [result, guests, wishes] = await Promise.all([
      getEditorStateFn(),
      getGuestSummaryFn(),
      listOwnWishesFn(),
    ])
    return {
      result,
      guestSummary: guests.ok ? guests.summary : null,
      wishCount: wishes.ok ? wishes.wishes.length : 0,
      now: new Date(),
    }
  },
  head: () => ({ meta: [{ title: 'Ringkasan · Temukala' }] }),
  component: DashboardHome,
})

function DashboardHome() {
  const { user } = Route.useRouteContext()
  const { result, guestSummary, wishCount, now } = Route.useLoaderData()
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description={`Selamat datang, ${user.name}.`} />
      {result.ok ? (
        <div className="space-y-4">
          <InvitationOverview state={result} now={now} />
          {guestSummary && guestSummary.guests > 0 ? (
            <RsvpSummaryCards summary={guestSummary} />
          ) : null}
          {wishCount > 0 ? (
            <p className="text-sm">
              <Link to="/dashboard/wishes" className="underline underline-offset-4">
                {wishCount.toLocaleString('id-ID')} ucapan dari tamu
              </Link>
            </p>
          ) : null}
        </div>
      ) : (
        <EmptyState
          icon={MailOpen}
          title="Undangan Anda sedang disiapkan"
          description="Admin Temukala akan menyiapkan undangan Anda. Hubungi admin jika ada pertanyaan."
        />
      )}
    </div>
  )
}
