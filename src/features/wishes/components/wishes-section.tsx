import { useForm } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { cn } from 'cn'
import { CircleAlert, Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import { listWishesFn, submitWishFn } from '../wishes.fn'
import { type PublicWish, WISH_LIMITS } from '../wishes.schema'
import { WISH_ERRORS, WISH_UNEXPECTED_ERROR } from './wish-labels'

const LOAD_ERROR = 'Ucapan belum termuat. Periksa koneksi, lalu coba lagi.'

/** Moves focus to an element when it appears. */
const focusOnMount = (node: HTMLElement | null) => node?.focus()

// Rendered inside a public theme (slots.wishes), so it uses the theme's --theme-* colours.
const fieldClass =
  'w-full rounded-2xl bg-(--theme-surface) px-4 text-base ring-1 ring-(--theme-muted) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg)'
const primaryButtonClass =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--theme-accent) px-6 text-base font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg) aria-disabled:cursor-not-allowed aria-disabled:opacity-60'
const secondaryButtonClass =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-(--theme-muted) px-5 text-sm font-medium outline-none hover:bg-(--theme-bg) focus-visible:ring-2 focus-visible:ring-(--theme-fg) aria-disabled:opacity-60'

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})

type WishesSectionProps = {
  slug: string
  /** Present on a personal link: the name is theirs and fixed; their wish can be edited. */
  guest: { displayName: string; guestKey: string; message: string | null } | null
  /**
   * First page, loaded with the page. Null when the list could not be loaded (the public read
   * limit, D12): the form still works, the list says to come back.
   */
  initial: { wishes: PublicWish[]; hasMore: boolean } | null
}

/** "Ucapan & doa": the form and the visible wishes, newest first. */
export function WishesSection({ slug, guest, initial }: WishesSectionProps) {
  const [more, setMore] = useState<{ wishes: PublicWish[]; hasMore: boolean } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  /** The first wish a "Tampilkan lebih banyak" added: focus moves there (the button may go). */
  const [firstNewId, setFirstNewId] = useState<string | null>(null)
  const shown = [...(initial?.wishes ?? []), ...(more?.wishes ?? [])]
  const hasMore = more ? more.hasMore : (initial?.hasMore ?? false)

  async function loadMore() {
    const last = shown.at(-1)
    if (!last) return
    setLoadingMore(true)
    setLoadError(null)
    try {
      const result = await listWishesFn({
        data: { slug, before: { createdAt: last.createdAt.getTime(), id: last.id } },
      })
      if (!result.ok) {
        setLoadError(LOAD_ERROR)
        return
      }
      setFirstNewId(result.wishes[0]?.id ?? null)
      setMore({ wishes: [...(more?.wishes ?? []), ...result.wishes], hasMore: result.hasMore })
    } catch {
      setLoadError(LOAD_ERROR)
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-8 text-left">
      {/* After sending, the list is reloaded from the start (more pages are dropped). */}
      <WishForm
        slug={slug}
        guest={guest}
        onSent={() => {
          setMore(null)
          setFirstNewId(null)
        }}
      />

      {shown.length > 0 ? (
        <ul className="space-y-3" aria-label="Ucapan dari tamu">
          {shown.map((wish) => (
            <li
              key={wish.id}
              ref={wish.id === firstNewId ? focusOnMount : undefined}
              tabIndex={wish.id === firstNewId ? -1 : undefined}
              className="space-y-1 rounded-2xl bg-(--theme-surface) p-4 ring-1 ring-(--theme-line) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg)"
            >
              <p className="font-medium break-words">{wish.name}</p>
              <p className="break-words whitespace-pre-line text-pretty">{wish.message}</p>
              <p className="text-xs text-(--theme-muted)">
                <time dateTime={wish.createdAt.toISOString()}>
                  {dateFormat.format(wish.createdAt)}
                </time>
              </p>
            </li>
          ))}
        </ul>
      ) : initial === null && !more ? (
        <p className="text-center text-(--theme-muted)">
          Ucapan belum termuat. Coba muat ulang halaman sebentar lagi.
        </p>
      ) : (
        <p className="text-center text-(--theme-muted)">Jadilah yang pertama mengirim ucapan.</p>
      )}

      {loadError ? (
        <p role="alert" className="text-center text-sm font-medium">
          {loadError}
        </p>
      ) : null}
      {hasMore ? (
        <div className="text-center">
          <button
            type="button"
            className={secondaryButtonClass}
            aria-disabled={loadingMore}
            onClick={() => {
              if (!loadingMore) void loadMore()
            }}
          >
            {loadingMore ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {loadingMore ? 'Memuat…' : 'Tampilkan lebih banyak'}
          </button>
        </div>
      ) : null}
    </div>
  )
}

function WishForm({
  slug,
  guest,
  onSent,
}: Pick<WishesSectionProps, 'slug' | 'guest'> & { onSent: () => void }) {
  const router = useRouter()
  const nameId = useId()
  const messageId = useId()
  const errorId = useId()
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<'name' | 'message' | null>(null)
  const editing = Boolean(guest?.message)
  const describedBy = (field: 'name' | 'message', extra?: string) =>
    [extra, invalidField === field ? errorId : undefined].filter(Boolean).join(' ') || undefined

  const form = useForm({
    defaultValues: { name: '', message: guest?.message ?? '', website: '' },
    onSubmit: async ({ value, formApi }) => {
      setFormError(null)
      setSent(null)
      setInvalidField(null)
      if (!guest && !value.name.trim()) {
        setInvalidField('name')
        setFormError('Isi nama Anda terlebih dahulu.')
        document.getElementById(nameId)?.focus()
        return
      }
      if (!value.message.trim()) {
        setInvalidField('message')
        setFormError('Tulis ucapan terlebih dahulu.')
        document.getElementById(messageId)?.focus()
        return
      }
      try {
        const result = await submitWishFn({
          data: {
            slug,
            guestKey: guest?.guestKey,
            name: guest ? undefined : value.name,
            message: value.message,
            website: value.website || undefined,
          },
        })
        if (!result.ok) {
          setFormError(WISH_ERRORS[result.code])
          return
        }
        // Personal link: the wish stays in the form (it can be edited); general: start fresh.
        if (!guest) formApi.reset({ name: value.name, message: '', website: '' })
        setSent(
          guest ? 'Ucapan Anda tersimpan. Terima kasih.' : 'Terima kasih, ucapan Anda terkirim.',
        )
        onSent()
        await router.invalidate()
      } catch {
        setFormError(WISH_UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.state.isSubmitting) void form.handleSubmit()
      }}
    >
      {guest ? (
        <div className="space-y-1 text-center text-(--theme-muted)">
          <p className="break-words">
            Mengirim sebagai{' '}
            <span className="font-medium text-(--theme-fg)">{guest.displayName}</span>
          </p>
          {editing ? (
            <p className="text-sm">Ucapan Anda sudah terkirim. Anda bisa mengubahnya di bawah.</p>
          ) : null}
        </div>
      ) : (
        <form.Field name="name">
          {(field) => (
            <div className="space-y-2">
              <label htmlFor={nameId} className="block text-sm font-medium">
                Nama
              </label>
              <input
                id={nameId}
                className={cn(fieldClass, 'h-12')}
                autoComplete="name"
                maxLength={WISH_LIMITS.nameMax}
                aria-invalid={invalidField === 'name' || undefined}
                aria-describedby={describedBy('name')}
                value={field.state.value}
                onChange={(event) => {
                  if (invalidField === 'name') setInvalidField(null)
                  field.handleChange(event.target.value)
                }}
              />
            </div>
          )}
        </form.Field>
      )}

      <form.Field name="message">
        {(field) => (
          <div className="space-y-2">
            <label htmlFor={messageId} className="block text-sm font-medium">
              Tulis ucapan Anda
            </label>
            <textarea
              id={messageId}
              rows={4}
              className={cn(fieldClass, 'min-h-28 py-3')}
              maxLength={WISH_LIMITS.messageMax}
              aria-invalid={invalidField === 'message' || undefined}
              aria-describedby={describedBy('message', `${messageId}-count`)}
              value={field.state.value}
              onChange={(event) => {
                if (invalidField === 'message') setInvalidField(null)
                setSent(null)
                field.handleChange(event.target.value)
              }}
            />
            <p
              id={`${messageId}-count`}
              className="text-right text-xs text-(--theme-muted) tabular-nums"
            >
              {field.state.value.length.toLocaleString('id-ID')} /{' '}
              {WISH_LIMITS.messageMax.toLocaleString('id-ID')}
            </p>
          </div>
        )}
      </form.Field>

      {/* Honeypot: hidden from people and assistive tech; bots tend to fill every field. */}
      <form.Field name="website">
        {(field) => (
          // inert: out of the focus order (also iOS field navigation) and of assistive tech.
          <div inert aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
            <label>
              Kosongkan kolom ini
              <input
                tabIndex={-1}
                autoComplete="off"
                data-1p-ignore
                data-lpignore="true"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </label>
          </div>
        )}
      </form.Field>

      {formError ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center justify-center gap-2 rounded-xl bg-(--theme-bg) px-3 py-2 text-sm font-medium ring-1 ring-(--theme-muted)"
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {formError}
        </p>
      ) : null}
      {/* Always mounted so the confirmation is announced. */}
      <p role="status" className="text-center text-sm font-medium empty:hidden">
        {sent ?? ''}
      </p>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(submitting) => (
          <button type="submit" aria-disabled={submitting} className={primaryButtonClass}>
            {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {submitting ? 'Mengirim…' : editing ? 'Perbarui ucapan' : 'Kirim ucapan'}
          </button>
        )}
      </form.Subscribe>
    </form>
  )
}
