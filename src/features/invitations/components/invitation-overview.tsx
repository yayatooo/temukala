import { Link } from '@tanstack/react-router'
import { Copy, Eye, Images, PencilLine, Users } from 'lucide-react'
import { toast } from 'sonner'
import { formatEventDate, getMainEvent } from '@/features/content/event-time'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import type { EditorState } from './editor/editor-labels'
import { CUSTOMER_INVITATION_STATE } from './invitation-state-labels'

const DAY_MS = 24 * 60 * 60 * 1000
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})

async function copyLink(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    toast.success('Tautan berhasil disalin.')
  } catch {
    toast.error('Gagal menyalin. Salin tautan secara manual.')
  }
}

/** Whole calendar days from today (in the event's time zone) to `date`; 0 on the day itself. */
function calendarDaysUntil(date: string, timeZone: string, now: Date) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)
  return Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS)
}

/** The customer's dashboard: where their invitation stands and what to do next. */
export function InvitationOverview({
  state,
  activeGuests,
  now,
}: {
  state: EditorState
  activeGuests: number
  now: Date
}) {
  const status = CUSTOMER_INVITATION_STATE[state.state]
  const mainEvent = getMainEvent(state.draft.events)
  const daysLeft = mainEvent ? calendarDaysUntil(mainEvent.date, mainEvent.timeZone, now) : null

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>
              <h2>Undangan Anda</h2>
            </CardTitle>
            <Badge variant={status.tone}>{status.label}</Badge>
          </div>
          <CardDescription>{status.hint}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Alamat undangan</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm break-all">{state.publicUrl}</span>
              {state.state === 'live' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copyLink(state.publicUrl)}
                >
                  <Copy aria-hidden="true" />
                  Salin tautan
                </Button>
              ) : null}
            </div>
          </div>
          {state.everPublished && state.hasUnpublishedChanges ? (
            <p className="text-sm">Ada perubahan yang belum diterbitkan.</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/dashboard/editor">
                <PencilLine aria-hidden="true" />
                Edit undangan
              </Link>
            </Button>
            <Button asChild variant="outline">
              <a href="/preview" target="_blank" rel="noreferrer">
                <Eye aria-hidden="true" />
                Pratinjau
                <span className="sr-only">(buka di tab baru)</span>
              </a>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/dashboard/media">
                <Images aria-hidden="true" />
                Media
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/dashboard/guests">
                <Users aria-hidden="true" />
                Tamu
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Acara</h2>
          </CardTitle>
          <CardDescription>
            {mainEvent
              ? `${mainEvent.name || 'Acara'} · ${formatEventDate(mainEvent)}`
              : 'Belum ada acara.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {daysLeft !== null && daysLeft > 0 ? (
            <p>
              <span className="text-3xl font-semibold tabular-nums">{daysLeft}</span> hari lagi
            </p>
          ) : daysLeft === 0 ? (
            <p className="text-lg font-semibold">Hari ini</p>
          ) : null}
          <p>
            <Link to="/dashboard/guests" className="underline underline-offset-4">
              <span className="tabular-nums">{activeGuests.toLocaleString('id-ID')}</span> tamu
              terdaftar
            </Link>
          </p>
          <p className="text-muted-foreground">
            {state.accessExpiresAt
              ? `Akses pilot sampai ${dateFormat.format(new Date(state.accessExpiresAt.getTime() - 1))}.`
              : 'Akses pilot tanpa batas waktu.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
