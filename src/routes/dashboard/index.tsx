import { createFileRoute, Link } from '@tanstack/react-router'
import { MailOpen, MessageSquareHeart } from 'lucide-react'
import { getGuestSummaryFn } from '@/features/guests/guests.fn'
import { InvitationOverview } from '@/features/invitations/components/invitation-overview'
import { getEditorStateFn } from '@/features/invitations/invitations.fn'
import { RsvpSummaryCards } from '@/features/rsvp/components/rsvp-summary'
import { countOwnWishesFn } from '@/features/wishes/wishes.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'

export const Route = createFileRoute('/dashboard/')({
  loader: async () => {
    const [result, guests, wishes] = await Promise.all([
      getEditorStateFn(),
      getGuestSummaryFn(),
      countOwnWishesFn(),
    ])
    return {
      result,
      guestSummary: guests.ok ? guests.summary : null,
      wishCounts: wishes.ok ? wishes.counts : null,
      now: new Date(),
    }
  },
  head: () => ({ meta: [{ title: 'Ringkasan · Temukala' }] }),
  component: DashboardHome,
})

function DashboardHome() {
  const { user } = Route.useRouteContext()
  const { result, guestSummary, wishCounts, now } = Route.useLoaderData()
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description={`Selamat datang, ${user.name}.`} />
      {result.ok ? (
        <div className="space-y-4">
          <InvitationOverview state={result} now={now} />
          {guestSummary && guestSummary.guests > 0 ? (
            <RsvpSummaryCards summary={guestSummary} />
          ) : null}
          {wishCounts && wishCounts.visible + wishCounts.hidden > 0 ? (
            <Link
              to="/dashboard/wishes"
              className="block rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:max-w-xs [&>*]:transition-colors hover:[&>*]:bg-muted/50"
            >
              <StatCard
                label="Ucapan"
                value={wishCounts.visible.toLocaleString('id-ID')}
                description={
                  wishCounts.hidden > 0
                    ? `tampil · ${wishCounts.hidden.toLocaleString('id-ID')} disembunyikan`
                    : 'tampil di undangan'
                }
                icon={MessageSquareHeart}
              />
            </Link>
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
