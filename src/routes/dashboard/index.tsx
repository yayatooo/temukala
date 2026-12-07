import { createFileRoute } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { InvitationOverview } from '@/features/invitations/components/invitation-overview'
import { getEditorStateFn } from '@/features/invitations/invitations.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/')({
  loader: async () => ({ result: await getEditorStateFn(), now: new Date() }),
  head: () => ({ meta: [{ title: 'Ringkasan · Temukala' }] }),
  component: DashboardHome,
})

function DashboardHome() {
  const { user } = Route.useRouteContext()
  const { result, now } = Route.useLoaderData()
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description={`Selamat datang, ${user.name}.`} />
      {result.ok ? (
        <InvitationOverview state={result} now={now} />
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
