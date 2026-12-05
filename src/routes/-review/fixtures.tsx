// Sample data shared by the temporary review pages. Not product data.
import type { DataTableColumn } from '@/shared/components/data-table'
import { Badge } from '@/shared/ui/badge'

export function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

export type SampleGuest = {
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

export const GUEST_COLUMNS: DataTableColumn<SampleGuest>[] = [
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

export const SAMPLE_GUESTS: SampleGuest[] = [
  { id: 'g1', name: 'Budi dan Keluarga', group: 'Keluarga', status: 'attending', people: 4 },
  { id: 'g2', name: 'Siti Rahmawati', group: 'Kantor', status: 'pending', people: 0 },
  { id: 'g3', name: 'Made Wirawan', group: 'Teman kuliah', status: 'attending', people: 2 },
  { id: 'g4', name: 'Yohanes Christian Saputra', group: 'Kantor', status: 'declined', people: 0 },
  { id: 'g5', name: 'Nur Aisyah', group: 'Keluarga', status: 'pending', people: 0 },
]
