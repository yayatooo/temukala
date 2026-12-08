import { createFileRoute } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { GuestList } from '@/features/guests/components/guest-list'
import { listGuestsFn } from '@/features/guests/guests.fn'
import { guestListSearchSchema } from '@/features/guests/guests.schema'
import { RsvpSummaryCards } from '@/features/rsvp/components/rsvp-summary'
import { summarizeRsvp } from '@/features/rsvp/rsvp.schema'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/guests')({
  validateSearch: guestListSearchSchema,
  // Search and filters run in the browser (at most 1,000 guests), so they never refetch.
  loader: () => listGuestsFn(),
  head: () => ({ meta: [{ title: 'Tamu · Temukala' }] }),
  component: GuestsPage,
})

function GuestsPage() {
  const result = Route.useLoaderData()
  const search = Route.useSearch()
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tamu"
        description="Daftar tamu dan tautan personalnya. Bagikan lewat WhatsApp, atau lewat menu ⋯ untuk Instagram dan aplikasi lain."
      />
      {result.ok ? (
        <div className="space-y-6">
          <RsvpSummaryCards summary={summarizeRsvp(result.guests)} />
          <GuestList data={result} search={search} />
        </div>
      ) : (
        <EmptyState
          icon={MailOpen}
          title="Undangan Anda belum tersedia"
          description="Tamu bisa ditambahkan setelah admin Temukala menyiapkan undangan Anda."
        />
      )}
    </div>
  )
}
