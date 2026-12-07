import { useRouter } from '@tanstack/react-router'
import { cn } from 'cn'
import { Check, Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { NativeSelect } from '@/shared/ui/native-select'
import { themeRegistry } from '@/themes/registry'
import {
  changeSlugFn,
  changeThemeFn,
  setLinkExpiryFn,
  unpublishInvitationFn,
} from '../../invitations.fn'
import { normalizeSlug } from '../../invitations.schema'
import { EDITOR_ERRORS, type EditorState, UNEXPECTED_ERROR } from './editor-labels'

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})

export function SettingsPanel({ state }: { state: EditorState }) {
  return (
    <div className="space-y-4">
      <ThemeCard state={state} />
      <SlugCard state={state} />
      <LinkExpiryCard state={state} />
      {state.everPublished && state.state !== 'draft' ? <UnpublishCard state={state} /> : null}
    </div>
  )
}

function ThemeCard({ state }: { state: EditorState }) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)

  async function choose(themeId: string) {
    if (themeId === state.themeId || pending) return
    setPending(themeId)
    try {
      const result = await changeThemeFn({ data: { themeId } })
      if (!result.ok) toast.error(EDITOR_ERRORS[result.code])
      else {
        await router.invalidate()
        toast.success('Tema berhasil diganti. Isi undangan tetap utuh.')
      }
    } catch {
      toast.error(UNEXPECTED_ERROR)
    } finally {
      setPending(null)
    }
  }

  return (
    <Card id="bagian-tema" className="scroll-mt-28">
      <CardHeader>
        <CardTitle>
          <h2>Tema</h2>
        </CardTitle>
        <CardDescription>
          Ganti tema kapan saja; isi undangan tidak berubah. Tamu melihat tema baru setelah Anda
          menerbitkan perubahan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {themeRegistry.map((theme) => {
            const active = theme.id === state.themeId
            return (
              <li key={theme.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => choose(theme.id)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-lg border p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active && 'border-primary bg-primary/5',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{theme.name}</span>
                    <span className="block text-sm text-muted-foreground">{theme.description}</span>
                  </span>
                  {pending === theme.id ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : active ? (
                    <Check className="size-4 text-primary" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}

function SlugCard({ state }: { state: EditorState }) {
  const router = useRouter()
  const inputId = useId()
  const [slug, setSlug] = useState(state.slug)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    const next = normalizeSlug(slug)
    setSlug(next)
    if (next === state.slug || saving) return
    setSaving(true)
    setError(null)
    try {
      const result = await changeSlugFn({ data: { slug: next } })
      if (!result.ok) setError(EDITOR_ERRORS[result.code])
      else {
        await router.invalidate()
        toast.success('Alamat undangan berhasil disimpan.')
      }
    } catch {
      setError(UNEXPECTED_ERROR)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id="bagian-alamat" className="scroll-mt-28">
      <CardHeader>
        <CardTitle>
          <h2>Alamat undangan</h2>
        </CardTitle>
        <CardDescription>
          {state.everPublished
            ? 'Alamat tidak bisa diubah lagi karena undangan sudah pernah diterbitkan dan mungkin sudah dibagikan.'
            : 'Bisa diubah sampai undangan diterbitkan pertama kali.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {state.everPublished ? (
          <p className="font-mono text-sm">/{state.slug}</p>
        ) : (
          <form
            noValidate
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              void save()
            }}
          >
            <Label htmlFor={inputId}>Alamat</Label>
            <div className="flex gap-2">
              <Input
                id={inputId}
                value={slug}
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(error)}
                onChange={(event) => setSlug(event.target.value)}
                onBlur={() => setSlug(normalizeSlug(slug))}
              />
              <Button type="submit" variant="outline" className="shrink-0" aria-disabled={saving}>
                {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                Simpan
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Huruf kecil, angka, dan tanda hubung. Tamu membuka /
              {normalizeSlug(slug) || state.slug}.
            </p>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </form>
        )}
      </CardContent>
    </Card>
  )
}

const EXPIRY_OPTIONS = [2, 3, 4, 5, 6, 7]

function LinkExpiryCard({ state }: { state: EditorState }) {
  const router = useRouter()
  const selectId = useId()
  const [saving, setSaving] = useState(false)
  const ended = state.state === 'link_ended'

  async function change(days: number) {
    setSaving(true)
    try {
      const result = await setLinkExpiryFn({ data: { days } })
      if (!result.ok) toast.error(EDITOR_ERRORS[result.code])
      else {
        await router.invalidate()
        toast.success('Masa berlaku tautan berhasil disimpan.')
      }
    } catch {
      toast.error(UNEXPECTED_ERROR)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id="bagian-masa-link" className="scroll-mt-28">
      <CardHeader>
        <CardTitle>
          <h2>Masa berlaku tautan</h2>
        </CardTitle>
        <CardDescription>
          Setelah acara terakhir, tautan undangan tetap bisa dibuka selama beberapa hari, lalu
          menampilkan ucapan terima kasih.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor={selectId}>Berlaku sampai</Label>
        <NativeSelect
          id={selectId}
          value={String(state.linkExpiryDays)}
          disabled={ended || saving}
          onChange={(event) => void change(Number(event.target.value))}
        >
          {EXPIRY_OPTIONS.map((days) => (
            <option key={days} value={days}>
              {days} hari setelah acara terakhir
            </option>
          ))}
        </NativeSelect>
        <p className="text-sm text-muted-foreground">
          {ended
            ? 'Masa berlaku tautan sudah berakhir.'
            : state.linkExpiresAt
              ? `Tautan berakhir pada ${dateFormat.format(new Date(state.linkExpiresAt.getTime() - 1))}, pukul 23.59 waktu acara.`
              : 'Tanggal berakhir muncul setelah Anda menambahkan acara.'}
        </p>
      </CardContent>
    </Card>
  )
}

function UnpublishCard({ state }: { state: EditorState }) {
  const router = useRouter()
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Tarik undangan</h2>
        </CardTitle>
        <CardDescription>
          Tamu tidak bisa membuka undangan sampai Anda menerbitkannya lagi. Isi undangan tidak
          dihapus.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmDialog
          trigger={
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              Tarik undangan
            </Button>
          }
          title="Tarik undangan dari tamu?"
          description="Semua tautan undangan langsung tidak bisa dibuka. Anda bisa menerbitkannya lagi kapan saja."
          confirmLabel="Tarik undangan"
          tone="destructive"
          onConfirm={async () => {
            const result = await unpublishInvitationFn({
              data: { invitationId: state.invitationId },
            })
            if (!result.ok) throw new ConfirmActionError(EDITOR_ERRORS[result.code])
            await router.invalidate()
            toast.success('Undangan berhasil ditarik.')
          }}
        />
      </CardContent>
    </Card>
  )
}
