import { cn } from 'cn'
import { Check, ImagePlus, Music, X } from 'lucide-react'
import { useState } from 'react'
import type { listMediaFn } from '@/features/media/media.fn'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'

export type LibraryItem = Extract<
  Awaited<ReturnType<typeof listMediaFn>>,
  { ok: true }
>['items'][number]

type MediaPickerProps = {
  kind: 'image' | 'audio'
  library: LibraryItem[]
  /** Ids currently chosen (one for a single slot). */
  selected: string[]
  multiple?: boolean
  max?: number
  triggerLabel: string
  onConfirm: (ids: string[]) => void
}

/** Choose files from the customer's media library (uploads happen on the Media page). */
export function MediaPicker({
  kind,
  library,
  selected,
  multiple = false,
  max = 1,
  triggerLabel,
  onConfirm,
}: MediaPickerProps) {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState<string[]>(selected)
  const items = library.filter((item) => item.kind === kind)

  function toggle(id: string) {
    if (!multiple) {
      setChoice([id])
      return
    }
    setChoice((current) =>
      current.includes(id)
        ? current.filter((existing) => existing !== id)
        : current.length < max
          ? [...current, id]
          : current,
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setChoice(selected)
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          {kind === 'image' ? <ImagePlus aria-hidden="true" /> : <Music aria-hidden="true" />}
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{kind === 'image' ? 'Pilih foto' : 'Pilih musik'}</DialogTitle>
          <DialogDescription>
            {multiple
              ? `Pilih hingga ${max} foto. Urutan mengikuti urutan pilihan.`
              : 'Pilih satu dari media yang sudah Anda unggah.'}
          </DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada {kind === 'image' ? 'foto' : 'musik'}.{' '}
            <a
              href="/dashboard/media"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Unggah di halaman Media
              <span className="sr-only"> (buka di tab baru)</span>
            </a>
            .
          </p>
        ) : kind === 'image' ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((item, itemIndex) => {
              const position = choice.indexOf(item.id)
              const chosen = position >= 0
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={chosen}
                    aria-label={`Foto ${itemIndex + 1}${multiple && chosen ? `, urutan ${position + 1}` : ''}`}
                    onClick={() => toggle(item.id)}
                    className={cn(
                      'relative block aspect-square w-full overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      chosen && 'ring-3 ring-primary',
                    )}
                  >
                    <img src={item.url} alt="" loading="lazy" className="size-full object-cover" />
                    {chosen ? (
                      <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        {multiple ? position + 1 : <Check className="size-4" aria-hidden="true" />}
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <ul className="space-y-3">
            {items.map((item, itemIndex) => (
              <li key={item.id} className="space-y-2 rounded-lg border p-3">
                {/* biome-ignore lint/a11y/useMediaCaption: background music has no spoken content */}
                <audio controls preload="none" src={item.url} className="w-full" />
                <Button
                  type="button"
                  size="sm"
                  variant={choice.includes(item.id) ? 'default' : 'outline'}
                  aria-pressed={choice.includes(item.id)}
                  onClick={() => toggle(item.id)}
                >
                  {choice.includes(item.id) ? <Check aria-hidden="true" /> : null}
                  {choice.includes(item.id) ? 'Dipilih' : `Pilih musik ${itemIndex + 1}`}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm(choice)
              setOpen(false)
            }}
          >
            Pakai
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** A chosen photo with a remove button (the form keeps only the id). */
export function ChosenPhoto({
  url,
  label,
  onRemove,
}: {
  url: string | undefined
  label: string
  onRemove: () => void
}) {
  return (
    <div className="relative size-24 overflow-hidden rounded-lg bg-muted">
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <span className="grid size-full place-items-center p-2 text-center text-xs text-muted-foreground">
          Foto tidak tersedia
        </span>
      )}
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="absolute top-1 right-1 size-7"
        aria-label={`Hapus ${label}`}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  )
}
