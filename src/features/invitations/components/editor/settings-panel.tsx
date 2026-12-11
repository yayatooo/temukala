import { useRouter } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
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
import { normalizeSlug, slugSchema } from '../../invitations.schema'
import { EDITOR_ERRORS, type EditorState, UNEXPECTED_ERROR } from './editor-labels'

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})

/** One compact card for the invitation's settings (side column of the editor). */
export function SettingsPanel({ state }: { state: EditorState }) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle>
          <h2>Pengaturan</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="divide-y px-4">
        <ThemeSetting state={state} />
        <SlugSetting state={state} />
        <LinkExpirySetting state={state} />
        {state.everPublished && state.state !== 'draft' ? <UnpublishSetting state={state} /> : null}
      </CardContent>
    </Card>
  )
}

/** One setting inside the card: a small heading and its control. */
function Setting({ id, title, children }: { id?: string; title?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 space-y-2 py-4">
      {title ? <h3 className="text-sm font-semibold">{title}</h3> : null}
      {children}
    </section>
  )
}

function ThemeSetting({ state }: { state: EditorState }) {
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

  const selectId = useId()
  return (
    <Setting id="bagian-tema" title="Tema">
      <Label htmlFor={selectId} className="sr-only">
        Tema
      </Label>
      <div className="flex items-center gap-2">
        <NativeSelect
          id={selectId}
          className="min-w-0 flex-1"
          // The choice shows at once while it is saved.
          value={pending ?? state.themeId}
          disabled={pending !== null}
          aria-describedby={`${selectId}-hint`}
          onChange={(event) => void choose(event.target.value)}
        >
          {themeRegistry.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.name}
            </option>
          ))}
        </NativeSelect>
        {pending ? <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" /> : null}
      </div>
      <p id={`${selectId}-hint`} className="text-xs text-muted-foreground">
        Isi undangan tetap utuh saat tema diganti.
      </p>
    </Setting>
  )
}

function SlugSetting({ state }: { state: EditorState }) {
  const router = useRouter()
  const inputId = useId()
  const [slug, setSlug] = useState(state.slug)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    const next = normalizeSlug(slug)
    setSlug(next)
    if (next === state.slug || saving) return
    // Same rules as the server, checked first: the server function's validator would answer a
    // reserved or too-short slug with a generic error instead of the reason.
    const parsed = slugSchema.safeParse(next)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? EDITOR_ERRORS.slug_invalid)
      return
    }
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
    <Setting id="bagian-alamat" title="Alamat undangan">
      {state.everPublished ? (
        <>
          <p className="font-mono text-sm break-all">/{state.slug}</p>
          <p className="text-xs text-muted-foreground">Terkunci setelah diterbitkan.</p>
        </>
      ) : (
        <form
          noValidate
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <Label htmlFor={inputId} className="sr-only">
            Alamat undangan
          </Label>
          <div className="flex gap-2">
            <Input
              id={inputId}
              value={slug}
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              aria-describedby={`${inputId}-hint`}
              onChange={(event) => setSlug(event.target.value)}
              onBlur={() => setSlug(normalizeSlug(slug))}
            />
            <Button type="submit" variant="outline" className="shrink-0" aria-disabled={saving}>
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Simpan
            </Button>
          </div>
          <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
            Bisa diubah sampai terbit pertama.
          </p>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </form>
      )}
    </Setting>
  )
}

const EXPIRY_OPTIONS = [2, 3, 4, 5, 6, 7]

function LinkExpirySetting({ state }: { state: EditorState }) {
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
    <Setting id="bagian-masa-link" title="Masa berlaku tautan">
      <Label htmlFor={selectId} className="sr-only">
        Masa berlaku tautan
      </Label>
      <NativeSelect
        id={selectId}
        value={String(state.linkExpiryDays)}
        disabled={ended || saving}
        aria-describedby={`${selectId}-hint`}
        onChange={(event) => void change(Number(event.target.value))}
      >
        {EXPIRY_OPTIONS.map((days) => (
          <option key={days} value={days}>
            {days} hari setelah acara
          </option>
        ))}
      </NativeSelect>
      <p id={`${selectId}-hint`} className="text-xs text-muted-foreground">
        {ended
          ? 'Masa berlaku tautan sudah berakhir.'
          : state.linkExpiresAt
            ? `Berakhir ${dateFormat.format(new Date(state.linkExpiresAt.getTime() - 1))}.`
            : 'Tanggal muncul setelah ada acara.'}
      </p>
    </Setting>
  )
}

function UnpublishSetting({ state }: { state: EditorState }) {
  const router = useRouter()
  return (
    // The button says it all; no heading repeating it.
    <Setting>
      <ConfirmDialog
        trigger={
          <Button
            type="button"
            variant="outline"
            className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            Tarik undangan
          </Button>
        }
        title="Tarik undangan dari tamu?"
        description="Semua tautan undangan langsung tidak bisa dibuka. Isi undangan tidak dihapus, dan Anda bisa menerbitkannya lagi kapan saja."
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
    </Setting>
  )
}
