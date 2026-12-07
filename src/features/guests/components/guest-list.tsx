import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import {
  Archive,
  ArchiveRestore,
  Copy,
  Info,
  Link2,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  PencilLine,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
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
import { GuestFormDialog } from './guest-form-dialog'
import { GUEST_ERRORS, GUEST_UNEXPECTED_ERROR } from './guest-labels'
import { guestLink, whatsAppMessage, whatsAppUrl } from './guest-share'

type GuestListData = Extract<Awaited<ReturnType<typeof listGuestsFn>>, { ok: true }>
type GuestRow = GuestListData['guests'][number]
type ShareInfo = Pick<GuestListData, 'invitationUrl' | 'coupleNames'>

function matches(guest: GuestRow, search: GuestListSearch) {
  if (search.group && guest.group !== search.group) return false
  if (!search.q) return true
  return guest.name.toLocaleLowerCase('id').includes(search.q.toLocaleLowerCase('id'))
}

/** The customer's guest list: search, group filter, active/archived, and sharing per guest. */
export function GuestList({ data, search }: { data: GuestListData; search: GuestListSearch }) {
  const navigate = useNavigate()
  const groupSelectId = useId()
  const [adding, setAdding] = useState(false)
  const view = search.view ?? 'active'
  const active = data.guests.filter((guest) => !guest.archivedAt)
  const archived = data.guests.filter((guest) => guest.archivedAt)
  const groups = [
    ...new Set(data.guests.flatMap((guest) => (guest.group ? [guest.group] : []))),
  ].sort((a, b) => a.localeCompare(b, 'id'))
  const shown = (view === 'archived' ? archived : active).filter((guest) => matches(guest, search))
  const full = data.guests.length >= GUEST_LIMITS.perInvitation
  const filtered = Boolean(search.q || search.group)

  function setSearch(next: Partial<GuestListSearch>) {
    void navigate({ to: '/dashboard/guests', search: (prev) => ({ ...prev, ...next }) })
  }

  const addButton = (
    <Button type="button" onClick={() => setAdding(true)} disabled={full}>
      <UserPlus aria-hidden="true" />
      Tambah tamu
    </Button>
  )

  return (
    <div className="space-y-4">
      {!data.live ? (
        <div className="flex gap-3 rounded-lg bg-muted p-4 text-sm">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Undangan belum tayang. Tamu yang membuka tautan akan melihat “Undangan belum tersedia”
            sampai Anda{' '}
            <Link to="/dashboard/editor" className="underline underline-offset-4">
              menerbitkannya
            </Link>
            .
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Tampilan daftar tamu" className="flex gap-1 rounded-lg bg-muted p-1">
          {(['active', 'archived'] as const).map((option) => (
            <Link
              key={option}
              to="/dashboard/guests"
              search={(prev) => ({ ...prev, view: option === 'active' ? undefined : option })}
              aria-current={view === option ? 'page' : undefined}
              className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
            >
              {option === 'active' ? 'Aktif' : 'Arsip'}
              <span className="ml-1.5 tabular-nums">
                {option === 'active' ? active.length : archived.length}
              </span>
            </Link>
          ))}
        </nav>
        <div className="ml-auto">{addButton}</div>
      </div>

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
      </div>

      {full ? <p className="text-sm text-muted-foreground">{GUEST_ERRORS.limit_reached}</p> : null}

      {shown.length > 0 ? (
        <ul className="space-y-2" aria-label={view === 'archived' ? 'Tamu diarsipkan' : 'Tamu'}>
          {shown.map((guest) => (
            <GuestItem key={guest.id} guest={guest} share={data} groups={groups} />
          ))}
        </ul>
      ) : filtered ? (
        <EmptyState
          icon={Users}
          title="Tidak ada tamu yang cocok"
          description="Ubah kata kunci atau pilih grup lain."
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

      <GuestFormDialog open={adding} onOpenChange={setAdding} groups={groups} />
    </div>
  )
}

async function copyGuestLink(guest: GuestRow, share: ShareInfo) {
  try {
    await navigator.clipboard.writeText(guestLink(share.invitationUrl, guest))
    toast.success(`Tautan untuk ${guest.name} disalin.`)
  } catch {
    toast.error('Gagal menyalin. Salin tautan secara manual.')
  }
}

type GuestDialog = 'edit' | 'regenerate' | 'archive' | null

function GuestItem({
  guest,
  share,
  groups,
}: {
  guest: GuestRow
  share: ShareInfo
  groups: string[]
}) {
  const router = useRouter()
  const [dialog, setDialog] = useState<GuestDialog>(null)
  const [restoring, setRestoring] = useState(false)
  const link = guestLink(share.invitationUrl, guest)
  const message = whatsAppMessage({
    guestName: guest.name,
    link,
    coupleNames: share.coupleNames,
  })

  /** Throws ConfirmActionError with a reason the customer can read (shown by the dialog). */
  async function runGuestAction(
    action: () => Promise<{ ok: true } | { ok: false; code: GuestErrorCode }>,
  ) {
    const result = await action()
    if (!result.ok) throw new ConfirmActionError(GUEST_ERRORS[result.code])
    await router.invalidate()
  }

  async function restore() {
    setRestoring(true)
    try {
      await runGuestAction(() =>
        setGuestArchivedFn({ data: { guestId: guest.id, archived: false } }),
      )
      toast.success(`${guest.name} dipulihkan.`)
    } catch (error) {
      toast.error(error instanceof ConfirmActionError ? error.message : GUEST_UNEXPECTED_ERROR)
    } finally {
      setRestoring(false)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium break-words">{guest.name}</p>
        {guest.group ? (
          <Badge variant="muted" className="mt-1">
            {guest.group}
          </Badge>
        ) : null}
      </div>

      {guest.archivedAt ? (
        <div className="flex flex-wrap gap-2">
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
          </Button>
          <ConfirmDialog
            trigger={
              <Button type="button" variant="ghost" size="sm" className="text-destructive">
                <Trash2 aria-hidden="true" />
                Hapus permanen
              </Button>
            }
            title="Hapus tamu ini permanen?"
            description={`${guest.name} akan dihapus dan tidak bisa dipulihkan.`}
            confirmLabel="Hapus permanen"
            tone="destructive"
            onConfirm={async () => {
              await runGuestAction(() => deleteGuestFn({ data: { guestId: guest.id } }))
              toast.success(`${guest.name} dihapus.`)
            }}
          />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyGuestLink(guest, share)}
          >
            <Copy aria-hidden="true" />
            Salin tautan
          </Button>
          <Button asChild size="sm">
            <a href={whatsAppUrl(message)} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden="true" />
              WhatsApp
              <span className="sr-only">(buka di tab baru)</span>
            </a>
          </Button>
          {/* Not modal: the dialogs it opens manage focus themselves. */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Lainnya untuk ${guest.name}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDialog('edit')}>
                <PencilLine aria-hidden="true" />
                Ubah
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog('regenerate')}>
                <Link2 aria-hidden="true" />
                Buat tautan baru
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setDialog('archive')}>
                <Archive aria-hidden="true" />
                Arsipkan
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <GuestFormDialog
        open={dialog === 'edit'}
        onOpenChange={(open) => setDialog(open ? 'edit' : null)}
        groups={groups}
        guest={guest}
      />
      <ConfirmDialog
        open={dialog === 'regenerate'}
        onOpenChange={(open) => setDialog(open ? 'regenerate' : null)}
        title="Buat tautan baru?"
        description={`Tautan lama untuk ${guest.name} tidak lagi menampilkan namanya. Kirim tautan baru ke tamu ini.`}
        confirmLabel="Buat tautan baru"
        onConfirm={async () => {
          await runGuestAction(() => regenerateGuestLinkFn({ data: { guestId: guest.id } }))
          toast.success('Tautan baru dibuat.')
        }}
      />
      <ConfirmDialog
        open={dialog === 'archive'}
        onOpenChange={(open) => setDialog(open ? 'archive' : null)}
        title="Arsipkan tamu ini?"
        description="Data tamu tidak lagi tampil dalam daftar aktif, dan tautannya tidak lagi menampilkan nama. Anda bisa memulihkannya dari Arsip."
        confirmLabel="Arsipkan"
        onConfirm={async () => {
          await runGuestAction(() =>
            setGuestArchivedFn({ data: { guestId: guest.id, archived: true } }),
          )
          toast.success(`${guest.name} diarsipkan.`)
        }}
      />
    </li>
  )
}
