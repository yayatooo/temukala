import { createFileRoute } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/')({
  head: () => ({ meta: [{ title: 'Ringkasan · Temukala' }] }),
  component: DashboardHome,
})

function DashboardHome() {
  const { user } = Route.useRouteContext()
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description={`Selamat datang, ${user.name}.`} />
      <EmptyState
        icon={MailOpen}
        title="Undangan Anda sedang disiapkan"
        description="Editor undangan akan tersedia di sini."
      />
    </div>
  )
}
