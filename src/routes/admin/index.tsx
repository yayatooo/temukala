import { createFileRoute } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/admin/')({
  head: () => ({ meta: [{ title: 'Ringkasan · Admin · Temukala' }] }),
  component: AdminHome,
})

function AdminHome() {
  const { user } = Route.useRouteContext()
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description={`Selamat datang, ${user.name}.`} />
      <EmptyState
        icon={Users}
        title="Belum ada customer"
        description="Pengelolaan customer dan undangan akan tersedia di sini."
      />
    </div>
  )
}
