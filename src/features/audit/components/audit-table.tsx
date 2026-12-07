import { ScrollText } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/shared/components/data-table'
import { EmptyState } from '@/shared/components/empty-state'
import type { listAuditEntriesFn } from '../audit.fn'
import { AUDIT_ACTIONS, type AuditAction } from '../audit.schema'

type AuditEntry = Awaited<ReturnType<typeof listAuditEntriesFn>>['entries'][number]

const ACTION_LABELS: Record<AuditAction, string> = {
  [AUDIT_ACTIONS.firstAdminCreated]: 'Admin pertama dibuat',
  [AUDIT_ACTIONS.passwordLinkCreated]: 'Link kata sandi dibuat',
  [AUDIT_ACTIONS.invitationCreated]: 'Undangan dibuat',
  [AUDIT_ACTIONS.invitationPublished]: 'Undangan diterbitkan',
  [AUDIT_ACTIONS.invitationUnpublished]: 'Undangan ditarik',
  [AUDIT_ACTIONS.customerCreated]: 'Customer dibuat',
  [AUDIT_ACTIONS.customerRenamed]: 'Nama customer diubah',
  [AUDIT_ACTIONS.customerSuspended]: 'Akun ditangguhkan',
  [AUDIT_ACTIONS.customerActivated]: 'Akun diaktifkan',
  [AUDIT_ACTIONS.invitationSuspended]: 'Undangan ditangguhkan',
  [AUDIT_ACTIONS.invitationActivated]: 'Undangan diaktifkan',
  [AUDIT_ACTIONS.invitationAccessChanged]: 'Masa akses diubah',
}

const isKnownAction = (action: string): action is AuditAction => action in ACTION_LABELS

const timeFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Asia/Jakarta',
})

const PURPOSE_LABELS: Record<string, string> = { invite: 'aktivasi', reset: 'atur ulang' }

function formatTime(value: string) {
  const time = new Date(value)
  return Number.isNaN(time.getTime()) ? value : timeFormat.format(time)
}

/** Known metadata in Indonesian; unknown keys are left out rather than shown in English. */
function describeMetadata(metadata: NonNullable<AuditEntry['metadata']>) {
  const parts: string[] = []
  if (metadata.resumed === true) parts.push('Onboarding tertunda dilanjutkan')
  if (typeof metadata.purpose === 'string') {
    parts.push(`Jenis: ${PURPOSE_LABELS[metadata.purpose] ?? metadata.purpose}`)
  }
  if (typeof metadata.expiresAt === 'string') {
    parts.push(`Berlaku sampai ${formatTime(metadata.expiresAt)}`)
  }
  if ('accessExpiresAt' in metadata) {
    parts.push(
      typeof metadata.accessExpiresAt === 'string'
        ? `Akses berakhir ${formatTime(metadata.accessExpiresAt)}`
        : 'Akses tanpa batas',
    )
  }
  return parts.join(' · ')
}

const COLUMNS: DataTableColumn<AuditEntry>[] = [
  {
    id: 'time',
    header: 'Waktu (WIB)',
    className: 'whitespace-nowrap',
    cell: (entry) => <span className="tabular-nums">{timeFormat.format(entry.createdAt)}</span>,
  },
  {
    id: 'action',
    header: 'Tindakan',
    cell: (entry) => (isKnownAction(entry.action) ? ACTION_LABELS[entry.action] : 'Tindakan lain'),
  },
  {
    id: 'actor',
    header: 'Oleh',
    cell: (entry) =>
      entry.actorType === 'system' ? (
        <span className="text-muted-foreground">Sistem</span>
      ) : (
        (entry.actorName ?? <span className="text-muted-foreground">Akun terhapus</span>)
      ),
  },
  {
    id: 'target',
    header: 'Untuk',
    cell: (entry) =>
      entry.targetLabel ? (
        <span className={entry.targetType === 'invitation' ? 'font-mono text-xs' : undefined}>
          {entry.targetType === 'invitation' ? `/${entry.targetLabel}` : entry.targetLabel}
        </span>
      ) : (
        <span className="text-muted-foreground">Tidak ditemukan</span>
      ),
  },
  {
    id: 'details',
    header: 'Rincian',
    cell: (entry) =>
      entry.metadata ? (
        <span className="text-xs text-muted-foreground">{describeMetadata(entry.metadata)}</span>
      ) : null,
  },
]

export function AuditTable({ entries, page }: { entries: AuditEntry[]; page: number }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={entries}
      getRowId={(entry) => entry.id}
      caption="Audit log"
      empty={
        page > 1 ? (
          <EmptyState
            icon={ScrollText}
            title="Tidak ada catatan di halaman ini"
            description="Halaman ini melewati catatan terakhir. Kembali ke halaman sebelumnya."
          />
        ) : (
          <EmptyState
            icon={ScrollText}
            title="Belum ada catatan"
            description="Tindakan penting admin dan customer akan tercatat di sini."
          />
        )
      }
    />
  )
}
