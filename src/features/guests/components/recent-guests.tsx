import { Link } from '@tanstack/react-router'
import { Copy, MessageCircle, Users } from 'lucide-react'
import { DataTable } from '@/shared/components/data-table'
import { EmptyState } from '@/shared/components/empty-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { renderShareMessage } from '../share-message'
import { type GuestListData, InvitationStateNotice, RsvpBadge } from './guest-list'
import { copyText, guestLink, whatsAppUrl } from './guest-share'

/** How many guests the dashboard shows before "Lihat semua tamu". */
const RECENT_LIMIT = 8

/**
 * The newest active guests with their RSVP status and quick sharing, so the customer can send
 * links straight from the dashboard. The full list lives on the guest page.
 */
export function RecentGuests({ data }: { data: GuestListData }) {
  const active = data.guests.filter((guest) => !guest.archivedAt)
  const recent = active.slice(0, RECENT_LIMIT)
  type Row = (typeof recent)[number]

  const share = (guest: Row) => {
    const link = guestLink(data.invitationUrl, guest)
    const message = renderShareMessage(data.shareMessage, {
      guestName: guest.name,
      link,
      coupleNames: data.coupleNames,
    })
    return { link, message }
  }

  return (
    <section aria-labelledby="tamu-terbaru" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="tamu-terbaru" className="text-base font-semibold">
          Tamu terbaru
        </h2>
        {active.length > 0 ? (
          <Button asChild variant="ghost" size="sm">
            <Link to="/dashboard/guests">
              Lihat semua tamu
              <span className="tabular-nums">({active.length.toLocaleString('id-ID')})</span>
            </Link>
          </Button>
        ) : null}
      </div>
      {/* Sharing a link of an invitation guests cannot open yet would only confuse them. */}
      {active.length > 0 ? <InvitationStateNotice state={data.state} /> : null}
      <DataTable<Row>
        caption="Tamu terbaru dan status kehadirannya"
        rows={recent}
        getRowId={(guest) => guest.id}
        empty={
          <EmptyState
            icon={Users}
            title="Belum ada tamu"
            description="Tambahkan tamu untuk membagikan undangan secara personal."
            action={
              <Button asChild>
                <Link to="/dashboard/guests">Tambah tamu</Link>
              </Button>
            }
          />
        }
        columns={[
          {
            id: 'name',
            header: 'Nama',
            // Wraps (table cells are nowrap); on phones the status sits here, not in a column.
            className: 'min-w-0 whitespace-normal',
            cell: (guest) => (
              <div className="space-y-1">
                <p className="font-medium break-words">{guest.name}</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="sm:hidden">
                    <RsvpBadge answer={guest.rsvp} />
                  </span>
                  {guest.group ? (
                    <Badge variant="muted" className="max-w-40 justify-start" title={guest.group}>
                      <span className="truncate">{guest.group}</span>
                    </Badge>
                  ) : null}
                </div>
              </div>
            ),
          },
          {
            id: 'rsvp',
            header: 'Kehadiran',
            className: 'hidden sm:table-cell',
            cell: (guest) => <RsvpBadge answer={guest.rsvp} />,
          },
          {
            id: 'share',
            header: 'Bagikan',
            align: 'right',
            className: 'w-px',
            cell: (guest) => {
              const { link, message } = share(guest)
              return (
                <div className="flex justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Salin tautan untuk ${guest.name}`}
                    title="Salin tautan"
                    onClick={() =>
                      void copyText(link, {
                        success: `Tautan untuk ${guest.name} berhasil disalin.`,
                        failure: 'Gagal menyalin tautan. Coba lagi.',
                      })
                    }
                  >
                    <Copy aria-hidden="true" />
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <a href={whatsAppUrl(message)} target="_blank" rel="noreferrer">
                      <MessageCircle aria-hidden="true" />
                      <span className="sr-only sm:not-sr-only">WhatsApp</span>
                      <span className="sr-only"> ke {guest.name} (buka di tab baru)</span>
                    </a>
                  </Button>
                </div>
              )
            },
          },
        ]}
      />
    </section>
  )
}
