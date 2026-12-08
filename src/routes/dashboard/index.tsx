import { createFileRoute, Link } from '@tanstack/react-router'
import { MailOpen, MessageSquareHeart } from 'lucide-react'
import { RecentGuests } from '@/features/guests/components/recent-guests'
import { listGuestsFn } from '@/features/guests/guests.fn'
import { InvitationOverview } from '@/features/invitations/components/invitation-overview'
import { getEditorStateFn } from '@/features/invitations/invitations.fn'
import { RsvpSummaryCards } from '@/features/rsvp/components/rsvp-summary'
import { formatCount, summarizeRsvp } from '@/features/rsvp/rsvp.schema'
import { countOwnWishesFn } from '@/features/wishes/wishes.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'

export const Route = createFileRoute('/dashboard/')({
  loader: async () => {
    const [result, guests, wishes] = await Promise.all([
      getEditorStateFn(),
      listGuestsFn(),
      countOwnWishesFn(),
    ])
    return {
      result,
      guests: guests.ok ? guests : null,
      wishCounts: wishes.ok ? wishes.counts : null,
      now: new Date(),
    }
  },
  head: () => ({ meta: [{ title: 'Ringkasan · Temukala' }] }),
  component: DashboardHome,
})

function DashboardHome() {
  const { user } = Route.useRouteContext()
  const { result, guests, wishCounts, now } = Route.useLoaderData()
  // Same rule as the guest page (summarizeRsvp), from the list loaded for the table.
  const summary = guests ? summarizeRsvp(guests.guests) : null
  // The Ucapan card while the draft shows wishes, or once any wish arrived (the published
  // invitation may still show them after the draft turned them off).
  const wishesOn =
    (result.ok && result.draft.rsvp.enabled && result.draft.rsvp.showWishes) ||
    (wishCounts !== null && wishCounts.visible + wishCounts.hidden > 0)
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description={`Selamat datang, ${user.name}.`} />
      {result.ok ? (
        <div className="space-y-6">
          <InvitationOverview state={result} now={now} />
          {summary && summary.guests > 0 ? (
            <RsvpSummaryCards summary={summary} showPending={false}>
              {wishesOn ? (
                <Link
                  to="/dashboard/wishes"
                  className="block rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring [&>*]:h-full [&>*]:transition-colors hover:[&>*]:bg-muted/50"
                >
                  <StatCard
                    label="Ucapan"
                    value={formatCount(wishCounts?.visible ?? 0)}
                    description={
                      wishCounts && wishCounts.hidden > 0
                        ? `tampil · ${formatCount(wishCounts.hidden)} disembunyikan`
                        : 'tampil di undangan'
                    }
                    icon={MessageSquareHeart}
                  />
                </Link>
              ) : null}
            </RsvpSummaryCards>
          ) : null}
          {guests ? <RecentGuests data={guests} /> : null}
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
