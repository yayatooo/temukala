import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import {
  Archive,
  ArchiveRestore,
  ClipboardCopy,
  Copy,
  Info,
  Link2,
  Loader2,
  MessageCircle,
  MessageSquareText,
  MoreHorizontal,
  PencilLine,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { CUSTOMER_INVITATION_STATE } from '@/features/invitations/components/invitation-state-labels'
import {
  formatPeople,
  RSVP_STATUS_LABELS,
  RSVP_STATUSES,
  type RsvpAnswer,
  rsvpStatus,
  rsvpStatusSchema,
} from '@/features/rsvp/rsvp.schema'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
import { EmptyState } from '@/shared/components/empty-state'
import { SearchForm } from '@/shared/components/search-form'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { Label } from '@/shared/ui/label'
import { NativeSelect } from '@/shared/ui/native-select'
import {
  deleteGuestFn,
  type listGuestsFn,
  regenerateGuestLinkFn,
  setGuestArchivedFn,
} from '../guests.fn'
import { GUEST_LIMITS, type GuestErrorCode, type GuestListSearch } from '../guests.schema'
import { renderShareMessage } from '../share-message'
import { GuestFormDialog } from './guest-form-dialog'
import { GUEST_ERRORS, GUEST_UNEXPECTED_ERROR } from './guest-labels'
import { copyText, guestLink, shareElsewhere, whatsAppUrl } from './guest-share'
import { ShareMessageDialog } from './share-message-dialog'

export type GuestListData = Extract<Awaited<ReturnType<typeof listGuestsFn>>, { ok: true }>
type GuestRow = GuestListData['guests'][number]
type ShareInfo = Pick<GuestListData, 'invitationUrl' | 'coupleNames' | 'shareMessage'>

/**
 * A dialog opened for one guest. Kept outside the rows (archiving or deleting removes the row),
 * and kept after closing (`open: false`) so the closing dialog still knows its guest.
 */
type GuestAction = {
  kind: 'edit' | 'regenerate' | 'archive' | 'delete'
  guest: GuestRow
  open: boolean
}

type ActionResult = { ok: true } | { ok: false; code: GuestErrorCode }

function matches(guest: GuestRow, search: GuestListSearch) {
  if (search.group && guest.group !== search.group) return false
  if (search.rsvp && rsvpStatus(guest.rsvp) !== search.rsvp) return false
  if (!search.q) return true
  return guest.name.toLocaleLowerCase('id').includes(search.q.toLocaleLowerCase('id'))
}

/** The row button a dialog was opened from: "Lainnya" on active rows, "Hapus permanen" on archived. */
const rowButtonId = (guestId: string, kind: 'menu' | 'delete') =>
  `tamu-${guestId}-${kind === 'menu' ? 'lainnya' : 'hapus'}`

/** The customer's guest list: search, group filter, active/archived, and sharing per guest. */
export function GuestList({ data, search }: { data: GuestListData; search: GuestListSearch }) {
  const navigate = useNavigate()
  const router = useRouter()
  const groupSelectId = useId()
  const limitId = useId()
  const statusSelectId = useId()
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const messageButtonRef = useRef<HTMLButtonElement>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const [adding, setAdding] = useState(false)
  const [editingMessage, setEditingMessage] = useState(false)
  const [action, setAction] = useState<GuestAction | null>(null)
  const view = search.view ?? 'active'
  const active = data.guests.filter((guest) => !guest.archivedAt)
  const archived = data.guests.filter((guest) => guest.archivedAt)
  const groups = [
    ...new Set(data.guests.flatMap((guest) => (guest.group ? [guest.group] : []))),
  ].sort((a, b) => a.localeCompare(b, 'id'))
  const shown = (view === 'archived' ? archived : active).filter((guest) => matches(guest, search))
  const full = data.guests.length >= GUEST_LIMITS.perInvitation
  const filtered = Boolean(search.q || search.group || search.rsvp)

  function setSearch(next: Partial<GuestListSearch>) {
    // From the page's own (validated) search: `prev` would be any route's params.
    void navigate({ to: '/dashboard/guests', search: { ...search, ...next } })
  }

  /** Throws ConfirmActionError with a reason the customer can read (shown by the dialog). */
  async function runGuestAction(run: () => Promise<ActionResult>) {
    const result = await run()
    if (!result.ok) throw new ConfirmActionError(GUEST_ERRORS[result.code])
    await router.invalidate()
  }

  /** After a row left the list, focus the list area instead of losing it to the page. */
  function focusResults() {
    resultsRef.current?.focus()
  }

  /**
   * Focus back on the row button the dialog came from (the menu item that opened it is gone).
   * After a successful archive or delete the row has already left the list (the dialog closes
   * only after the list reloaded), so focus goes to the list instead.
   */
  function returnFocus(event: Event) {
    if (!action) return
    event.preventDefault()
    const origin = document.getElementById(
      rowButtonId(action.guest.id, action.kind === 'delete' ? 'delete' : 'menu'),
    )
    if (origin) origin.focus()
    else focusResults()
  }

  function dialogProps(kind: GuestAction['kind']) {
    return {
      open: action?.kind === kind && action.open,
      onOpenChange: (open: boolean) => {
        if (!open) setAction((current) => current && { ...current, open: false })
      },
      onCloseAutoFocus: returnFocus,
    }
  }

  const addButton = (
    <Button
      ref={addButtonRef}
      type="button"
      aria-disabled={full}
      aria-describedby={full ? limitId : undefined}
      onClick={() => {
        if (!full) setAdding(true)
      }}
    >
      <UserPlus aria-hidden="true" />
      Tambah tamu
    </Button>
  )

  return (
    <div className="space-y-4">
      <InvitationStateNotice state={data.state} />

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Tampilan daftar tamu" className="flex gap-1 rounded-lg bg-muted p-1">
          {(['active', 'archived'] as const).map((option) => (
            <Link
              key={option}
              to="/dashboard/guests"
              search={{ ...search, view: option === 'active' ? undefined : option }}
              aria-current={view === option ? 'page' : undefined}
              className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground outline-none pointer-coarse:min-h-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
            >
              {option === 'active' ? 'Aktif' : 'Arsip'}
              <span className="ml-1.5 tabular-nums">
                {option === 'active' ? active.length : archived.length}
              </span>
            </Link>
          ))}
        </nav>
        <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
          <Button
            ref={messageButtonRef}
            type="button"
            variant="outline"
            onClick={() => setEditingMessage(true)}
          >
            <MessageSquareText aria-hidden="true" />
            Atur pesan
          </Button>
          {/* Only one "Tambah tamu" at a time: the empty state shows its own. */}
          {data.guests.length > 0 ? addButton : null}
        </div>
      </div>

      {data.guests.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <SearchForm
            label="Cari tamu"
            placeholder="Cari nama tamu"
            query={search.q}
            onSearch={(q) => setSearch({ q })}
          />
          {groups.length > 0 ? (
            <div className="flex items-center gap-2">
              <Label htmlFor={groupSelectId} className="text-sm text-muted-foreground">
                Grup
              </Label>
              <NativeSelect
                id={groupSelectId}
                value={search.group ?? ''}
                onChange={(event) => setSearch({ group: event.target.value || undefined })}
              >
                <option value="">Semua grup</option>
                {groups.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </NativeSelect>
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <Label htmlFor={statusSelectId} className="text-sm text-muted-foreground">
              Kehadiran
            </Label>
            <NativeSelect
              id={statusSelectId}
              value={search.rsvp ?? ''}
              onChange={(event) =>
                setSearch({ rsvp: rsvpStatusSchema.safeParse(event.target.value).data })
              }
            >
              <option value="">Semua</option>
              {RSVP_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {RSVP_STATUS_LABELS[status]}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
      ) : null}

      {full ? (
        <p id={limitId} className="text-sm text-muted-foreground">
          {GUEST_ERRORS.limit_reached}
        </p>
      ) : null}

      {/* Focus lands here when a row leaves the list (archive, restore, delete). */}
      <section
        ref={resultsRef}
        tabIndex={-1}
        aria-label="Daftar tamu"
        className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* Always mounted: screen readers announce changes, not a region inserted with text. */}
        <p role="status" className="sr-only">
          {filtered ? `${shown.length.toLocaleString('id-ID')} tamu ditemukan` : ''}
        </p>
        {shown.length > 0 ? (
          <ul
            aria-label={view === 'archived' ? 'Tamu diarsipkan' : 'Tamu'}
            className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10"
          >
            {shown.map((guest) => (
              <GuestItem
                key={guest.id}
                guest={guest}
                share={data}
                onAction={(kind) => setAction({ kind, guest, open: true })}
                onRestored={focusResults}
                runGuestAction={runGuestAction}
              />
            ))}
          </ul>
        ) : filtered ? (
          <EmptyState
            icon={Users}
            title="Tidak ada tamu yang cocok"
            description="Ubah kata kunci atau filter lainnya."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => setSearch({ q: undefined, group: undefined, rsvp: undefined })}
              >
                Hapus filter
              </Button>
            }
          />
        ) : view === 'archived' ? (
          <EmptyState
            icon={Archive}
            title="Belum ada tamu yang diarsipkan"
            description="Tamu yang diarsipkan tidak tampil di daftar aktif dan tautannya tidak lagi menampilkan nama."
          />
        ) : (
          <EmptyState
            icon={Users}
            title="Belum ada tamu"
            description="Tambahkan tamu untuk membagikan undangan secara personal."
            action={addButton}
          />
        )}
      </section>

      <ShareMessageDialog
        open={editingMessage}
        onOpenChange={setEditingMessage}
        message={data.shareMessage}
        coupleNames={data.coupleNames}
        sample={active[0] ?? null}
        invitationUrl={data.invitationUrl}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          messageButtonRef.current?.focus()
        }}
      />
      <GuestFormDialog
        open={adding}
        onOpenChange={setAdding}
        groups={groups}
        // The empty state's button is gone once the first guest exists: use the toolbar's.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          addButtonRef.current?.focus()
        }}
      />
      <GuestFormDialog
        {...dialogProps('edit')}
        groups={groups}
        guest={action?.kind === 'edit' ? action.guest : undefined}
      />
      <ConfirmDialog
        {...dialogProps('regenerate')}
        title="Buat tautan baru?"
        description={`Tautan lama untuk ${action?.guest.name ?? ''} tidak lagi menampilkan namanya. Kirim tautan baru ke tamu ini.`}
        confirmLabel="Buat tautan baru"
        onConfirm={async () => {
          const guest = action?.guest
          if (!guest) return
          await runGuestAction(() => regenerateGuestLinkFn({ data: { guestId: guest.id } }))
          toast.success(`Tautan baru untuk ${guest.name} dibuat.`)
        }}
      />
      <ConfirmDialog
        {...dialogProps('archive')}
        title="Arsipkan tamu ini?"
        description={`${action?.guest.name ?? ''} tidak lagi tampil dalam daftar aktif, dan tautannya tidak lagi menampilkan nama. Anda bisa memulihkannya dari Arsip.`}
        confirmLabel="Arsipkan"
        onConfirm={async () => {
          const guest = action?.guest
          if (!guest) return
          await runGuestAction(() =>
            setGuestArchivedFn({ data: { guestId: guest.id, archived: true } }),
          )
          toast.success(`${guest.name} diarsipkan.`)
        }}
      />
      <ConfirmDialog
        {...dialogProps('delete')}
        title="Hapus tamu ini permanen?"
        description={`${action?.guest.name ?? ''} akan dihapus dan tidak bisa dipulihkan.`}
        confirmLabel="Hapus permanen"
        tone="destructive"
        onConfirm={async () => {
          const guest = action?.guest
          if (!guest) return
          await runGuestAction(() => deleteGuestFn({ data: { guestId: guest.id } }))
          toast.success(`${guest.name} dihapus.`)
        }}
      />
    </div>
  )
}

/** Why guests cannot open the invitation yet, and what helps (publishing only helps a draft). */
export function InvitationStateNotice({ state }: { state: GuestListData['state'] }) {
  if (state === 'live') return null
  return (
    <div className="flex gap-3 rounded-lg bg-muted p-4 text-sm">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {state === 'draft' ? (
        <p>
          Undangan belum tayang. Tamu yang membuka tautan akan melihat “Undangan belum tersedia”
          sampai Anda{' '}
          <Link to="/dashboard/editor" className="underline underline-offset-4">
            menerbitkannya
          </Link>
          .
        </p>
      ) : (
        <p>{CUSTOMER_INVITATION_STATE[state].hint}</p>
      )}
    </div>
  )
}

function GuestItem({
  guest,
  share,
  onAction,
  onRestored,
  runGuestAction,
}: {
  guest: GuestRow
  share: ShareInfo
  onAction: (kind: GuestAction['kind']) => void
  onRestored: () => void
  runGuestAction: (run: () => Promise<ActionResult>) => Promise<void>
}) {
  const [restoring, setRestoring] = useState(false)
  const forGuest = <span className="sr-only"> untuk {guest.name}</span>
  const link = guestLink(share.invitationUrl, guest)
  const message = renderShareMessage(share.shareMessage, {
    guestName: guest.name,
    link,
    coupleNames: share.coupleNames,
  })

  async function restore() {
    setRestoring(true)
    try {
      await runGuestAction(() =>
        setGuestArchivedFn({ data: { guestId: guest.id, archived: false } }),
      )
      toast.success(`${guest.name} dipulihkan.`)
      onRestored()
    } catch (error) {
      toast.error(error instanceof ConfirmActionError ? error.message : GUEST_UNEXPECTED_ERROR)
      setRestoring(false)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-3 p-4">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium break-words">{guest.name}</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <RsvpBadge answer={guest.rsvp} />
          {guest.group ? (
            <Badge variant="muted" className="max-w-40 justify-start" title={guest.group}>
              <span className="truncate">{guest.group}</span>
            </Badge>
          ) : null}
        </div>
      </div>

      {guest.archivedAt ? (
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={restoring}
            onClick={() => {
              if (!restoring) void restore()
            }}
          >
            {restoring ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <ArchiveRestore aria-hidden="true" />
            )}
            Pulihkan
            {forGuest}
          </Button>
          <Button
            id={rowButtonId(guest.id, 'delete')}
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => onAction('delete')}
          >
            <Trash2 aria-hidden="true" />
            Hapus permanen
            {forGuest}
          </Button>
        </div>
      ) : (
        // 44 px targets on touch screens (brand §08).
        <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 sm:flex sm:w-auto pointer-coarse:[&_[data-slot=button]]:h-11">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              void copyText(link, {
                success: `Tautan untuk ${guest.name} berhasil disalin.`,
                failure: 'Gagal menyalin tautan. Coba lagi.',
              })
            }
          >
            <Copy aria-hidden="true" />
            {/* Short on phones: three actions share one row at 360 px. */}
            <span className="sm:hidden">
              Salin<span className="sr-only"> tautan</span>
            </span>
            <span className="max-sm:hidden">Salin tautan</span>
            {forGuest}
          </Button>
          <Button asChild size="sm">
            <a href={whatsAppUrl(message)} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Bagikan via </span>
              WhatsApp
              <span className="sr-only"> ke {guest.name} (buka di tab baru)</span>
            </a>
          </Button>
          {/* Not modal: the dialogs it opens trap focus themselves. */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                id={rowButtonId(guest.id, 'menu')}
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Lainnya untuk ${guest.name}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-48">
              <DropdownMenuItem onSelect={() => void shareElsewhere(message)}>
                <Share2 aria-hidden="true" />
                <span className="flex flex-col">
                  Bagikan ke aplikasi lain
                  <span className="text-xs text-muted-foreground">
                    Instagram, Telegram, dan lainnya
                  </span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() =>
                  void copyText(message, {
                    success: `Pesan untuk ${guest.name} berhasil disalin.`,
                    failure: 'Gagal menyalin pesan. Coba lagi, atau bagikan lewat WhatsApp.',
                  })
                }
              >
                <ClipboardCopy aria-hidden="true" />
                Salin pesan
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onAction('edit')}>
                <PencilLine aria-hidden="true" />
                Ubah
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onAction('regenerate')}>
                <Link2 aria-hidden="true" />
                Buat tautan baru
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onAction('archive')}>
                <Archive aria-hidden="true" />
                Arsipkan
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </li>
  )
}

/** The guest's RSVP at a glance: "Hadir · 4 orang", "Tidak hadir" or "Belum menjawab". */
export function RsvpBadge({ answer }: { answer: RsvpAnswer | null }) {
  const status = rsvpStatus(answer)
  const label = RSVP_STATUS_LABELS[status]
  // Quiet colours: the row's actions keep the accent; "Belum menjawab" stands out by its outline.
  if (status === 'attending' && answer) {
    return <Badge variant="secondary">{`${label} · ${formatPeople(answer.attendees)}`}</Badge>
  }
  return <Badge variant={status === 'declined' ? 'muted' : 'outline'}>{label}</Badge>
}
