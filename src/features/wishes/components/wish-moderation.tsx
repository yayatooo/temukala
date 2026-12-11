import { Link, useRouter } from '@tanstack/react-router'
import { Eye, EyeOff, Loader2, MessageSquareHeart } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/shared/components/empty-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { type listOwnWishesFn, setWishHiddenFn } from '../wishes.fn'
import type { WishListSearch } from '../wishes.schema'
import { WISH_ERRORS, WISH_SHOW_LIMIT_ERROR, WISH_TOGGLE_ERROR } from './wish-labels'

export type OwnWishesData = Extract<Awaited<ReturnType<typeof listOwnWishesFn>>, { ok: true }>
type OwnWish = OwnWishesData['wishes'][number]

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
})

const VIEW_LABELS = { visible: 'Tampil', hidden: 'Disembunyikan' } as const

/** The customer's wishes: what guests see, and what was hidden. Hiding is reversible. */
export function WishModeration({ data, search }: { data: OwnWishesData; search: WishListSearch }) {
  const view = search.view ?? 'visible'
  const listRef = useRef<HTMLElement>(null)
  const visible = data.wishes.filter((wish) => !wish.hiddenAt)
  const hidden = data.wishes.filter((wish) => wish.hiddenAt)
  const shown = view === 'hidden' ? hidden : visible

  return (
    <div className="space-y-4">
      <nav aria-label="Tampilan ucapan" className="flex w-fit gap-1 rounded-lg bg-muted p-1">
        {(['visible', 'hidden'] as const).map((option) => (
          <Link
            key={option}
            to="/dashboard/wishes"
            search={{ view: option === 'visible' ? undefined : option }}
            aria-current={view === option ? 'page' : undefined}
            className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground outline-none pointer-coarse:min-h-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
          >
            {VIEW_LABELS[option]}
            <span className="ml-1.5 tabular-nums">
              {(option === 'visible' ? visible : hidden).length.toLocaleString('id-ID')}
            </span>
          </Link>
        ))}
      </nav>

      {/* Focus lands here when a wish leaves the current view. */}
      <section
        ref={listRef}
        tabIndex={-1}
        aria-label="Daftar ucapan"
        className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {shown.length > 0 ? (
          <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
            {shown.map((wish) => (
              <WishItem key={wish.id} wish={wish} onMoved={() => listRef.current?.focus()} />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={MessageSquareHeart}
            title={view === 'hidden' ? 'Tidak ada ucapan yang disembunyikan' : 'Belum ada ucapan'}
            description={
              view === 'hidden'
                ? 'Ucapan yang Anda sembunyikan tidak terlihat oleh tamu dan muncul di sini.'
                : 'Ucapan dari tamu akan muncul di sini dan langsung tampil di undangan.'
            }
          />
        )}
      </section>
    </div>
  )
}

function WishItem({ wish, onMoved }: { wish: OwnWish; onMoved: () => void }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const isHidden = Boolean(wish.hiddenAt)

  async function toggle() {
    setPending(true)
    try {
      const result = await setWishHiddenFn({ data: { wishId: wish.id, hidden: !isHidden } })
      if (!result.ok) {
        toast.error(
          result.code === 'limit_reached' ? WISH_SHOW_LIMIT_ERROR : WISH_ERRORS[result.code],
        )
        setPending(false)
        return
      }
      await router.invalidate()
      toast.success(isHidden ? 'Ucapan ditampilkan lagi.' : 'Ucapan disembunyikan dari tamu.')
      onMoved()
    } catch {
      toast.error(WISH_TOGGLE_ERROR)
      setPending(false)
    }
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 font-medium wrap-anywhere">{wish.name}</p>
          <Badge variant="muted">{wish.fromPersonalLink ? 'Tautan personal' : 'Tautan umum'}</Badge>
        </div>
        <p className="text-sm break-words whitespace-pre-line text-pretty">{wish.message}</p>
        <p className="text-xs text-muted-foreground">
          <time dateTime={wish.createdAt.toISOString()}>{dateFormat.format(wish.createdAt)}</time>
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        aria-disabled={pending}
        onClick={() => {
          if (!pending) void toggle()
        }}
      >
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : isHidden ? (
          <Eye aria-hidden="true" />
        ) : (
          <EyeOff aria-hidden="true" />
        )}
        {isHidden ? 'Tampilkan lagi' : 'Sembunyikan'}
        <span className="sr-only"> ucapan dari {wish.name}</span>
      </Button>
    </li>
  )
}
