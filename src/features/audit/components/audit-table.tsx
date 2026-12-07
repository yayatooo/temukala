import { ScrollText } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/shared/components/data-table'
import { EmptyState } from '@/shared/components/empty-state'
import type { listAuditEntriesFn } from '../audit.fn'
import { ACTION_LABELS, isKnownAction } from './audit-labels'

type AuditEntry = Awaited<ReturnType<typeof listAuditEntriesFn>>['entries'][number]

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

export function AuditTable({
  entries,
  page,
  filtered,
}: {
  entries: AuditEntry[]
  page: number
  /** A search or action filter is active. */
  filtered: boolean
}) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={entries}
      getRowId={(entry) => entry.id}
      caption="Audit log"
      empty={
        filtered && page === 1 ? (
          <EmptyState
            icon={ScrollText}
            title="Tidak ada catatan yang cocok"
            description="Coba kata kunci lain atau pilih semua tindakan."
          />
        ) : page > 1 ? (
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
