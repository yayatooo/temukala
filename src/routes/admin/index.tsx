import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Ban,
  CalendarCheck,
  CalendarX,
  EyeOff,
  FilePen,
  Hourglass,
  UserPlus,
  Users,
} from 'lucide-react'
import { formatDateTime } from '@/features/customers/components/customer-labels'
import { getAdminOverviewFn } from '@/features/customers/customers.fn'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'
import { Button } from '@/shared/ui/button'

export const Route = createFileRoute('/admin/')({
  loader: () => getAdminOverviewFn(),
  head: () => ({ meta: [{ title: 'Ringkasan · Admin · Temukala' }] }),
  component: AdminOverview,
})

function AdminOverview() {
  const overview = Route.useLoaderData()
  return (
    <div className="space-y-8">
      <PageHeader
        title="Ringkasan"
        description={`Kondisi per ${formatDateTime(overview.asOf)} WIB.`}
        actions={
          <Button asChild>
            <Link to="/admin/customers" search={{ create: true }}>
              <UserPlus aria-hidden="true" />
              Tambah customer
            </Link>
          </Button>
        }
      />
      <section aria-labelledby="customers-heading" className="space-y-3">
        <h2 id="customers-heading" className="text-sm font-semibold text-foreground">
          Customer
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Total customer" value={overview.customers.total} icon={Users} />
          <StatCard
            label="Belum aktivasi"
            value={overview.customers.invited}
            description="Belum mengatur kata sandi"
            icon={Hourglass}
          />
          <StatCard label="Akun ditangguhkan" value={overview.customers.suspended} icon={Ban} />
        </div>
      </section>
      <section aria-labelledby="invitations-heading" className="space-y-3">
        <h2 id="invitations-heading" className="text-sm font-semibold text-foreground">
          Undangan
        </h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Tayang"
            value={overview.invitations.live}
            description="Dapat dibuka tamu saat ini"
            icon={CalendarCheck}
          />
          <StatCard
            label="Draf"
            value={overview.invitations.draft}
            description="Belum diterbitkan"
            icon={FilePen}
          />
          <StatCard
            label="Berakhir"
            value={overview.invitations.ended}
            description="Masa tautan atau akses habis"
            icon={CalendarX}
          />
          <StatCard
            label="Ditangguhkan"
            value={overview.invitations.hidden}
            description="Undangan atau akun ditangguhkan"
            icon={EyeOff}
          />
        </div>
      </section>
    </div>
  )
}
