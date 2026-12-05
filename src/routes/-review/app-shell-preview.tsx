// TEMPORARY AppShell preview for the P1 review. Nav labels follow the PRD customer
// dashboard (§5); every item points to this preview route.
import { linkOptions } from '@tanstack/react-router'
import {
  ArrowLeft,
  CalendarCheck,
  LayoutDashboard,
  Link2,
  MailOpen,
  Palette,
  Send,
  UserPlus,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppShell, type AppShellNavItem } from '@/shared/components/app-shell'
import { DataTable } from '@/shared/components/data-table'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'
import { Button } from '@/shared/ui/button'
import { GUEST_COLUMNS, SAMPLE_GUESTS } from './fixtures'

const SECTIONS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'undangan', label: 'Undangan saya', icon: MailOpen },
  { id: 'tema', label: 'Tema', icon: Palette },
  { id: 'tamu', label: 'Tamu', icon: Users },
  { id: 'rsvp', label: 'RSVP & ucapan', icon: CalendarCheck },
  { id: 'bagikan', label: 'Bagikan', icon: Send },
] as const

const NAV_ITEMS: AppShellNavItem[] = SECTIONS.map((section) => ({
  label: section.label,
  icon: section.icon,
  link: linkOptions({ to: '/review/app-shell/$section', params: { section: section.id } }),
}))

const SECONDARY_NAV_ITEMS: AppShellNavItem[] = [
  { label: 'Kembali ke review', icon: ArrowLeft, link: linkOptions({ to: '/' }), exact: true },
]

export function AppShellPreview({ section }: { section: string }) {
  const current = SECTIONS.find((item) => item.id === section) ?? SECTIONS[0]

  return (
    <AppShell
      sectionLabel="Dashboard"
      homeLink={linkOptions({ to: '/review/app-shell/$section', params: { section: 'ringkasan' } })}
      navItems={NAV_ITEMS}
      secondaryNavItems={SECONDARY_NAV_ITEMS}
      breadcrumbs={[
        {
          label: 'Aditya & Anindya',
          link: linkOptions({ to: '/review/app-shell/$section', params: { section: 'ringkasan' } }),
        },
        { label: current.label },
      ]}
      user={{ name: 'Aditya Pratama', email: 'aditya@example.com' }}
      onSignOut={() => toast.message('Contoh: keluar dari akun.')}
    >
      {current.id === 'ringkasan' ? <OverviewExample /> : null}
      {current.id === 'tamu' ? <GuestsExample /> : null}
      {current.id !== 'ringkasan' && current.id !== 'tamu' ? (
        <div className="space-y-6">
          <PageHeader title={current.label} />
          <EmptyState
            icon={current.icon}
            title="Belum tersedia di preview"
            description="Halaman ini dibangun di module terkait (lihat docs/phase-plan.md)."
          />
        </div>
      ) : null}
    </AppShell>
  )
}

function OverviewExample() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan"
        description="Aditya & Anindya · Sabtu, 14 Februari 2027"
        actions={
          <Button variant="outline">
            <Link2 data-icon="inline-start" />
            Salin tautan
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tamu terdaftar" value="120" description="5 grup" icon={Users} />
        <StatCard label="Hadir" value="58" description="97 orang" icon={CalendarCheck} />
        <StatCard label="Tidak hadir" value="12" icon={Users} />
        <StatCard label="Belum menjawab" value="50" icon={MailOpen} />
      </div>
    </div>
  )
}

function GuestsExample() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tamu"
        description="Kelola daftar tamu dan bagikan undangan personal."
        actions={
          <Button>
            <UserPlus data-icon="inline-start" />
            Tambah tamu
          </Button>
        }
      />
      <DataTable
        caption="Daftar tamu"
        columns={GUEST_COLUMNS}
        rows={SAMPLE_GUESTS}
        getRowId={(guest) => guest.id}
      />
    </div>
  )
}
