// TEMPORARY P1 review page (shown at `/`). Lets Yato review shared components before they
// are used in modules. Replace with the real landing in M12 (docs/phase-plan.md).
import { useForm } from '@tanstack/react-form'
import {
  Archive,
  CalendarCheck,
  LayoutDashboard,
  Link2,
  MailQuestion,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { AppShell, type AppShellNavItem } from '@/shared/components/app-shell'
import { BrandLogo } from '@/shared/components/brand-logo'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { DataTable, type DataTableColumn } from '@/shared/components/data-table'
import { EmptyState } from '@/shared/components/empty-state'
import { FormField } from '@/shared/components/form-field'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

export function P1Review() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-10 md:px-8 md:py-14">
      <div className="space-y-6">
        <BrandLogo className="h-7" />
        <PageHeader
          title="Review komponen P1"
          description="Halaman sementara untuk meninjau fondasi brand dan komponen shared sebelum dipakai di module. Diganti landing page di M12."
        />
      </div>

      <ReviewSection title="Warna" note="Brand kit v1.0 §03. Warm Neutral hanya untuk dekorasi.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {BRAND_COLORS.map((color) => (
            <div key={color.hex} className="space-y-2">
              <div
                className="h-16 rounded-lg ring-1 ring-foreground/10"
                style={{ backgroundColor: color.hex }}
              />
              <div>
                <p className="text-sm font-medium">{color.name}</p>
                <p className="text-xs text-muted-foreground uppercase tabular-nums">{color.hex}</p>
              </div>
            </div>
          ))}
        </div>
      </ReviewSection>

      <ReviewSection
        title="Tipografi"
        note="Outfit untuk display/marketing, Plus Jakarta Sans untuk UI (§04)."
      >
        <div className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
          <TypeSample label="Hero · Outfit 600">
            <p className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.035em] text-primary md:text-[64px]">
              Setiap temu, punya cerita.
            </p>
          </TypeSample>
          <TypeSample label="H2 · Outfit 600">
            <p className="font-display text-[26px] leading-[1.25] font-semibold md:text-4xl">
              Pilih tema undangan Anda
            </p>
          </TypeSample>
          <TypeSample label="Judul halaman · Plus Jakarta Sans 700">
            <p className="text-2xl leading-[1.3] font-bold md:text-[28px]">Daftar tamu</p>
          </TypeSample>
          <TypeSample label="Body · 16px">
            <p className="max-w-prose text-base leading-relaxed">
              Buat undangan pernikahan yang personal, bagikan kepada orang terkasih, dan kelola
              konfirmasi kehadiran dalam satu tempat.
            </p>
          </TypeSample>
          <TypeSample label="UI · 14px / Caption · 12px">
            <p className="text-sm font-medium">Simpan draf</p>
            <p className="text-xs font-medium text-muted-foreground">Terakhir disimpan 10.24</p>
          </TypeSample>
        </div>
      </ReviewSection>

      <ReviewSection
        title="Tombol, input, badge"
        note="40px untuk mouse, 44px di layar sentuh. Satu tombol utama per area."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button>Terbitkan undangan</Button>
          <Button variant="outline">Pratinjau</Button>
          <Button variant="secondary">Simpan draf</Button>
          <Button variant="ghost">Batal</Button>
          <Button variant="destructive">Hapus</Button>
          <Button variant="link">Lihat detail</Button>
          <Button disabled>Tidak aktif</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline">
            <Link2 data-icon="inline-start" />
            Salin tautan
          </Button>
          <Button size="icon" variant="outline" aria-label="Arsipkan">
            <Archive />
          </Button>
          <Badge>Diterbitkan</Badge>
          <Badge variant="secondary">Draf</Badge>
          <Badge variant="muted">Keluarga</Badge>
          <Badge variant="destructive">Ditangguhkan</Badge>
        </div>
        <div className="max-w-sm">
          <Input placeholder="Cari nama tamu" aria-label="Cari nama tamu" />
        </div>
      </ReviewSection>

      <ReviewSection
        title="PageHeader + StatCard"
        note="Jumlah tamu dan jumlah orang ditampilkan terpisah (PRD §9)."
      >
        <PageHeader
          title="Ringkasan undangan"
          description="Aditya & Anindya · Sabtu, 14 Februari 2027"
          actions={
            <>
              <Button variant="outline">
                <Link2 data-icon="inline-start" />
                Salin tautan
              </Button>
              <Button>
                <UserPlus data-icon="inline-start" />
                Tambah tamu
              </Button>
            </>
          }
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Tamu terdaftar" value="120" description="5 grup" icon={Users} />
          <StatCard label="Hadir" value="58" description="97 orang" icon={CalendarCheck} />
          <StatCard label="Tidak hadir" value="12" icon={Users} />
          <StatCard label="Belum menjawab" value="50" icon={MailQuestion} />
        </div>
      </ReviewSection>

      <ReviewSection
        title="DataTable + EmptyState"
        note="Tabel sederhana tanpa library; kosong → EmptyState."
      >
        <DataTable
          caption="Daftar tamu"
          columns={GUEST_COLUMNS}
          rows={SAMPLE_GUESTS}
          getRowId={(guest) => guest.id}
        />
        <DataTable
          caption="Daftar tamu kosong"
          columns={GUEST_COLUMNS}
          rows={[]}
          getRowId={(guest) => guest.id}
          empty={
            <EmptyState
              icon={Users}
              title="Belum ada tamu"
              description="Tambahkan tamu untuk membagikan undangan secara personal."
              action={
                <Button>
                  <UserPlus data-icon="inline-start" />
                  Tambah tamu
                </Button>
              }
            />
          }
        />
      </ReviewSection>

      <ReviewSection
        title="FormField"
        note="TanStack Form + Zod. Error tampil setelah blur atau submit."
      >
        <GuestFormExample />
      </ReviewSection>

      <ReviewSection
        title="ConfirmDialog"
        note="Dialog tetap terbuka sampai aksi selesai. Sukses hanya setelah konfirmasi server."
      >
        <div className="flex flex-wrap gap-3">
          <ConfirmDialog
            trigger={<Button>Terbitkan undangan</Button>}
            title="Terbitkan undangan?"
            description="Undangan akan dapat dibuka melalui tautan yang Anda bagikan."
            confirmLabel="Terbitkan"
            onConfirm={async () => {
              await wait(900)
              toast.success('Undangan telah diterbitkan.')
            }}
          />
          <ConfirmDialog
            trigger={<Button variant="outline">Arsipkan tamu</Button>}
            title="Arsipkan tamu ini?"
            description="Data tamu tidak lagi tampil dalam daftar aktif."
            confirmLabel="Arsipkan"
            tone="destructive"
            onConfirm={async () => {
              await wait(700)
              toast.success('Tamu diarsipkan.')
            }}
          />
          <ConfirmDialog
            trigger={<Button variant="ghost">Simulasi gagal</Button>}
            title="Terbitkan undangan?"
            description="Contoh ketika koneksi gagal: dialog tetap terbuka dan menampilkan pesan."
            confirmLabel="Terbitkan"
            onConfirm={async () => {
              await wait(700)
              throw new Error('Simulated network failure')
            }}
          />
        </div>
      </ReviewSection>

      <ReviewSection
        title="AppShell"
        note="Sidebar di desktop. Perkecil jendela (< 768px) untuk top bar + menu sheet."
      >
        <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
          <AppShell sectionLabel="Dashboard" navItems={SAMPLE_NAV} className="min-h-[560px]">
            <div className="space-y-6">
              <PageHeader title="Ringkasan" description="Contoh isi halaman di dalam AppShell." />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <StatCard label="Tamu terdaftar" value="120" icon={Users} />
                <StatCard label="Hadir" value="58" description="97 orang" icon={CalendarCheck} />
              </div>
            </div>
          </AppShell>
        </div>
      </ReviewSection>
    </div>
  )
}

function ReviewSection({
  title,
  note,
  children,
}: {
  title: string
  note: string
  children: ReactNode
}) {
  return (
    <section className="space-y-5">
      <div className="space-y-1 border-b border-border pb-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

function TypeSample({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 px-5 py-4 md:grid-cols-[200px_1fr] md:items-baseline md:gap-6">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  )
}

const guestFormSchema = z.object({
  name: z.string().trim().min(1, 'Isi nama tamu terlebih dahulu.'),
  group: z.string().trim(),
})

function GuestFormExample() {
  const form = useForm({
    defaultValues: { name: '', group: '' },
    validators: { onBlur: guestFormSchema, onSubmit: guestFormSchema },
    onSubmit: ({ value }) => {
      toast.message(`Contoh: "${value.name}" valid. Belum dikirim ke server.`)
    },
  })

  return (
    <form
      noValidate
      className="max-w-md space-y-5 rounded-xl bg-card p-5 ring-1 ring-foreground/10"
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
    >
      <form.Field name="name">
        {(field) => (
          <FormField field={field} label="Nama tamu">
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="group">
        {(field) => (
          <FormField field={field} label="Grup" description="Opsional, mis. Keluarga atau Kantor.">
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <Button type="submit">Tambah tamu</Button>
    </form>
  )
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

const BRAND_COLORS = [
  { name: 'Slate Blue', hex: '#30496A' },
  { name: 'Off-White', hex: '#F4F3EF' },
  { name: 'Pale Blue-Gray', hex: '#DCE3EA' },
  { name: 'Warm Neutral', hex: '#C8BDAA' },
  { name: 'Ink', hex: '#232830' },
]

type SampleGuest = {
  id: string
  name: string
  group: string
  status: 'attending' | 'declined' | 'pending'
  people: number
}

const STATUS_LABEL: Record<SampleGuest['status'], string> = {
  attending: 'Hadir',
  declined: 'Tidak hadir',
  pending: 'Belum menjawab',
}

const GUEST_COLUMNS: DataTableColumn<SampleGuest>[] = [
  {
    id: 'name',
    header: 'Nama',
    cell: (guest) => <span className="font-medium">{guest.name}</span>,
  },
  { id: 'group', header: 'Grup', cell: (guest) => <Badge variant="muted">{guest.group}</Badge> },
  {
    id: 'status',
    header: 'Status',
    cell: (guest) => (
      <Badge variant={guest.status === 'attending' ? 'secondary' : 'muted'}>
        {STATUS_LABEL[guest.status]}
      </Badge>
    ),
  },
  { id: 'people', header: 'Jumlah orang', align: 'right', cell: (guest) => guest.people },
]

const SAMPLE_GUESTS: SampleGuest[] = [
  { id: 'g1', name: 'Budi dan Keluarga', group: 'Keluarga', status: 'attending', people: 4 },
  { id: 'g2', name: 'Siti Rahmawati', group: 'Kantor', status: 'pending', people: 0 },
  { id: 'g3', name: 'Made Wirawan', group: 'Teman kuliah', status: 'attending', people: 2 },
  { id: 'g4', name: 'Yohanes Christian Saputra', group: 'Kantor', status: 'declined', people: 0 },
  { id: 'g5', name: 'Nur Aisyah', group: 'Keluarga', status: 'pending', people: 0 },
]

const SAMPLE_NAV: AppShellNavItem[] = [
  { label: 'Ringkasan', to: '/', icon: LayoutDashboard, exact: true },
  { label: 'Dashboard', to: '/dashboard', icon: Users },
  { label: 'Admin', to: '/admin', icon: Shield },
]
