import { useRouter } from '@tanstack/react-router'
import { cn } from 'cn'
import { ImagePlus, Loader2, Music, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
import { EmptyState } from '@/shared/components/empty-state'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Label } from '@/shared/ui/label'
import { deleteMediaFn, type listMediaFn } from '../media.fn'
import { MEDIA_LIMITS } from '../media.schema'
import { prepareImage, UnsupportedImageError } from './prepare-image'
import { MEDIA_ERRORS, uploadMedia } from './upload-media'

type Library = Extract<Awaited<ReturnType<typeof listMediaFn>>, { ok: true }>
type MediaItem = Library['items'][number]

/** A photo being uploaded: local preview until the real file is ready; kept for a retry. */
type PendingPhoto = {
  clientId: string
  file: File
  previewUrl: string
  error?: string
}

const MB = 1024 * 1024
const formatMb = (bytes: number) =>
  `${(bytes / MB).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`

// The file input is visually hidden behind a label styled as a button: show the keyboard focus
// of the input on that label.
const FILE_BUTTON_FOCUS =
  'cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2'

export function MediaLibrary({ library }: { library: Library }) {
  const photos = library.items.filter((item) => item.kind === 'image')
  const tracks = library.items.filter((item) => item.kind === 'audio')
  return (
    <div className="space-y-6">
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span className="whitespace-nowrap tabular-nums">
          {library.usage.images} dari {MEDIA_LIMITS.images} foto
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {library.usage.audios} dari {MEDIA_LIMITS.audios} musik
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {formatMb(library.usage.bytes)} dari {formatMb(MEDIA_LIMITS.totalBytes)} terpakai
        </span>
      </p>
      <PhotosCard photos={photos} />
      <MusicCard tracks={tracks} />
    </div>
  )
}

function PhotosCard({ photos }: { photos: MediaItem[] }) {
  const router = useRouter()
  const inputId = useId()
  const [pending, setPending] = useState<PendingPhoto[]>([])
  const uploading = pending.some((photo) => !photo.error)
  // Failed tiles hold no space on the server: only uploads in progress count.
  const inProgress = pending.filter((photo) => !photo.error).length
  const atLimit = photos.length + inProgress >= MEDIA_LIMITS.images

  // Syncs with the browser's object URLs: release the previews still shown when leaving the page.
  const previewUrls = useRef(new Set<string>())
  useEffect(() => {
    const urls = previewUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [])

  function updatePending(clientId: string, change: Partial<PendingPhoto>) {
    setPending((list) => list.map((p) => (p.clientId === clientId ? { ...p, ...change } : p)))
  }

  function removePending(photo: Pick<PendingPhoto, 'clientId' | 'previewUrl'>) {
    URL.revokeObjectURL(photo.previewUrl)
    previewUrls.current.delete(photo.previewUrl)
    setPending((list) => list.filter((p) => p.clientId !== photo.clientId))
  }

  /** True when the photo is uploaded and shown from R2. */
  async function uploadPhoto({ file, clientId, previewUrl }: PendingPhoto) {
    const fail = (error: string) => {
      updatePending(clientId, { error })
      return false
    }
    let prepared: Awaited<ReturnType<typeof prepareImage>>
    try {
      prepared = await prepareImage(file)
    } catch (error) {
      return fail(
        error instanceof UnsupportedImageError
          ? 'Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.'
          : MEDIA_ERRORS.invalid_file,
      )
    }
    if (prepared.blob.size > MEDIA_LIMITS.imageBytes) {
      return fail('Foto masih lebih dari 2 MB setelah diperkecil. Gunakan foto lain.')
    }
    const result = await uploadMedia(
      {
        kind: 'image',
        mime: prepared.mime,
        size: prepared.blob.size,
        width: prepared.width,
        height: prepared.height,
      },
      prepared.blob,
    )
    if (!result.ok) return fail(result.message)
    // Decode the real file before swapping it in, so the tile does not blink.
    const image = new Image()
    image.src = result.item.url
    await image.decode().catch(() => undefined)
    await router.invalidate()
    removePending({ clientId, previewUrl })
    return true
  }

  async function uploadBatch(batch: PendingPhoto[]) {
    let uploaded = 0
    // One at a time: the quota is checked per file on the server.
    for (const photo of batch) {
      if (await uploadPhoto(photo)) uploaded += 1
    }
    if (uploaded > 0) {
      toast.success(
        uploaded === 1 ? 'Foto berhasil diunggah.' : `${uploaded} foto berhasil diunggah.`,
      )
    }
  }

  function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const queued = Array.from(files, (file) => {
      const previewUrl = URL.createObjectURL(file)
      previewUrls.current.add(previewUrl)
      return { file, clientId: crypto.randomUUID(), previewUrl }
    })
    setPending((list) => [...list, ...queued])
    void uploadBatch(queued)
  }

  function retry(photo: PendingPhoto) {
    updatePending(photo.clientId, { error: undefined })
    void uploadBatch([photo])
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>
              <h2>Foto</h2>
            </CardTitle>
            <CardDescription>
              Foto diperkecil otomatis sebelum diunggah. Pilih foto untuk sampul, mempelai, dan
              galeri di editor undangan.
            </CardDescription>
          </div>
          {atLimit ? (
            <p className="text-sm text-muted-foreground">
              Batas {MEDIA_LIMITS.images} foto tercapai.
            </p>
          ) : (
            <div>
              <input
                id={inputId}
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                className="peer sr-only"
                onChange={(event) => {
                  onFiles(event.currentTarget.files)
                  event.currentTarget.value = ''
                }}
              />
              <Button asChild aria-disabled={uploading}>
                <label htmlFor={inputId} className={FILE_BUTTON_FOCUS}>
                  {uploading ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus aria-hidden="true" />
                  )}
                  {uploading ? 'Mengunggah…' : 'Unggah foto'}
                </label>
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {photos.length === 0 && pending.length === 0 ? (
          <EmptyState
            icon={ImagePlus}
            title="Belum ada foto"
            description="Unggah foto prewedding atau momen favorit Anda."
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pending.map((photo) => (
              <li key={photo.clientId} className="space-y-2">
                <div
                  className={cn(
                    'relative aspect-square overflow-hidden rounded-lg bg-muted',
                    photo.error && 'ring-2 ring-destructive',
                  )}
                >
                  <img
                    src={photo.previewUrl}
                    alt=""
                    className={cn(
                      'size-full object-cover',
                      photo.error ? 'opacity-40 grayscale' : 'opacity-60',
                    )}
                  />
                  {photo.error ? null : (
                    <div role="status" className="absolute inset-0 grid place-items-center">
                      <Loader2 className="size-6 animate-spin text-foreground" aria-hidden="true" />
                      <span className="sr-only">Mengunggah {photo.file.name}</span>
                    </div>
                  )}
                </div>
                {photo.error ? (
                  <div className="space-y-1">
                    <p role="alert" className="text-xs text-destructive">
                      {photo.error}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => retry(photo)}
                      >
                        Coba lagi
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removePending(photo)}
                      >
                        Tutup
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
            {photos.map((photo) => (
              <li key={photo.id} className="space-y-2">
                <div className="aspect-square overflow-hidden rounded-lg bg-muted">
                  <img
                    src={photo.url}
                    alt=""
                    loading="lazy"
                    width={photo.width ?? undefined}
                    height={photo.height ?? undefined}
                    className="size-full object-cover"
                  />
                </div>
                <MediaActions item={photo} label="foto" />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function MusicCard({ tracks }: { tracks: MediaItem[] }) {
  const router = useRouter()
  const inputId = useId()
  const rightsId = useId()
  const [rightsConfirmed, setRightsConfirmed] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const full = tracks.length >= MEDIA_LIMITS.audios

  async function onFile(file: File | undefined) {
    if (!file) return
    setError(null)
    const isMp3 = file.type === 'audio/mpeg' || file.name.toLowerCase().endsWith('.mp3')
    if (!isMp3) {
      setError('Gunakan file MP3.')
      return
    }
    if (file.size > MEDIA_LIMITS.audioBytes) {
      setError('Musik maksimal 10 MB.')
      return
    }
    setUploading(true)
    const result = await uploadMedia(
      { kind: 'audio', mime: 'audio/mpeg', size: file.size, rightsConfirmed: true },
      file,
    )
    setUploading(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setRightsConfirmed(false)
    await router.invalidate()
    toast.success('Musik berhasil diunggah.')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Musik latar</h2>
        </CardTitle>
        <CardDescription>Satu file MP3, maksimal 10 MB.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {tracks.map((track) => (
          <div key={track.id} className="space-y-2">
            {/* biome-ignore lint/a11y/useMediaCaption: background music has no spoken content */}
            <audio controls preload="none" src={track.url} className="w-full" />
            <MediaActions item={track} label="musik" />
          </div>
        ))}
        {full ? null : (
          <div className="space-y-3">
            <div className="flex min-h-11 items-center gap-3">
              <input
                id={rightsId}
                type="checkbox"
                className="size-5 shrink-0 accent-primary"
                checked={rightsConfirmed}
                onChange={(event) => {
                  setRightsConfirmed(event.currentTarget.checked)
                  setError(null)
                }}
              />
              <Label htmlFor={rightsId} className="leading-relaxed font-normal">
                Saya berhak menggunakan musik ini (milik sendiri atau sudah berlisensi).
              </Label>
            </div>
            {rightsConfirmed ? (
              <div>
                <input
                  id={inputId}
                  type="file"
                  accept="audio/mpeg,.mp3"
                  className="peer sr-only"
                  disabled={uploading}
                  onChange={(event) => {
                    setError(null)
                    void onFile(event.currentTarget.files?.[0])
                    event.currentTarget.value = ''
                  }}
                />
                <Button asChild variant="outline" aria-disabled={uploading}>
                  <label htmlFor={inputId} className={FILE_BUTTON_FOCUS}>
                    {uploading ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Music aria-hidden="true" />
                    )}
                    {uploading ? 'Mengunggah…' : 'Unggah musik'}
                  </label>
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Centang pernyataan di atas untuk mengunggah musik.
              </p>
            )}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function MediaActions({ item, label }: { item: MediaItem; label: 'foto' | 'musik' }) {
  const router = useRouter()
  if (item.inUse) {
    return (
      <Badge variant="muted" className="w-fit">
        Dipakai di undangan
      </Badge>
    )
  }
  return (
    <ConfirmDialog
      trigger={
        <Button type="button" variant="ghost" size="sm" className="text-destructive">
          <Trash2 aria-hidden="true" />
          Hapus {label}
        </Button>
      }
      title={`Hapus ${label} ini?`}
      description={`${label === 'foto' ? 'Foto' : 'Musik'} akan dihapus permanen dari penyimpanan.`}
      confirmLabel="Hapus"
      tone="destructive"
      onConfirm={async () => {
        const result = await deleteMediaFn({ data: { mediaId: item.id } })
        if (!result.ok) throw new ConfirmActionError(MEDIA_ERRORS[result.code])
        await router.invalidate()
        toast.success(`${label === 'foto' ? 'Foto' : 'Musik'} berhasil dihapus.`)
      }}
    />
  )
}
