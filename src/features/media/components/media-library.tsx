import { useRouter } from '@tanstack/react-router'
import { ImagePlus, Loader2, Music, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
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

/** A photo being uploaded: local preview until the real file is ready. */
type PendingPhoto = { clientId: string; previewUrl: string; name: string; error?: string }

const MB = 1024 * 1024
const formatMb = (bytes: number) =>
  `${(bytes / MB).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`

export function MediaLibrary({ library }: { library: Library }) {
  const photos = library.items.filter((item) => item.kind === 'image')
  const tracks = library.items.filter((item) => item.kind === 'audio')
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {library.usage.images} dari {MEDIA_LIMITS.images} foto · {library.usage.audios} dari{' '}
        {MEDIA_LIMITS.audios} musik · {formatMb(library.usage.bytes)} dari{' '}
        {formatMb(MEDIA_LIMITS.totalBytes)} terpakai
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

  async function uploadPhoto(file: File, clientId: string) {
    const fail = (error: string) =>
      setPending((list) => list.map((p) => (p.clientId === clientId ? { ...p, error } : p)))
    let prepared: Awaited<ReturnType<typeof prepareImage>>
    try {
      prepared = await prepareImage(file)
    } catch (error) {
      fail(
        error instanceof UnsupportedImageError
          ? 'Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.'
          : MEDIA_ERRORS.invalid_file,
      )
      return
    }
    if (prepared.blob.size > MEDIA_LIMITS.imageBytes) {
      fail('Foto masih lebih dari 2 MB setelah diperkecil. Gunakan foto lain.')
      return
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
    if (!result.ok) {
      fail(result.message)
      return
    }
    // Decode the real file before swapping it in, so the tile does not blink.
    const image = new Image()
    image.src = result.item.url
    await image.decode().catch(() => undefined)
    await router.invalidate()
    removePending(clientId)
  }

  function removePending(clientId: string) {
    setPending((list) => {
      const photo = list.find((p) => p.clientId === clientId)
      if (photo) URL.revokeObjectURL(photo.previewUrl)
      return list.filter((p) => p.clientId !== clientId)
    })
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const queued = Array.from(files, (file) => ({
      file,
      clientId: crypto.randomUUID(),
      previewUrl: URL.createObjectURL(file),
    }))
    setPending((list) => [
      ...list,
      ...queued.map(({ file, clientId, previewUrl }) => ({
        clientId,
        previewUrl,
        name: file.name,
      })),
    ])
    // One at a time: the quota is checked per file on the server.
    for (const { file, clientId } of queued) await uploadPhoto(file, clientId)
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
          <div>
            <input
              id={inputId}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(event) => {
                void onFiles(event.currentTarget.files)
                event.currentTarget.value = ''
              }}
            />
            <Button asChild aria-disabled={uploading}>
              <label htmlFor={inputId} className="cursor-pointer">
                {uploading ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus aria-hidden="true" />
                )}
                {uploading ? 'Mengunggah…' : 'Unggah foto'}
              </label>
            </Button>
          </div>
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
                <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                  <img
                    src={photo.previewUrl}
                    alt=""
                    className="size-full object-cover opacity-60"
                  />
                  {photo.error ? null : (
                    <div className="absolute inset-0 grid place-items-center">
                      <Loader2 className="size-6 animate-spin text-foreground" aria-hidden="true" />
                      <span className="sr-only">Mengunggah {photo.name}</span>
                    </div>
                  )}
                </div>
                {photo.error ? (
                  <div className="space-y-1">
                    <p role="alert" className="text-xs text-destructive">
                      {photo.error}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removePending(photo.clientId)}
                    >
                      Tutup
                    </Button>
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
            <div className="flex items-start gap-2">
              <input
                id={rightsId}
                type="checkbox"
                className="mt-1 size-4 accent-primary"
                checked={rightsConfirmed}
                onChange={(event) => setRightsConfirmed(event.currentTarget.checked)}
              />
              <Label htmlFor={rightsId} className="leading-relaxed font-normal">
                Saya berhak menggunakan musik ini (milik sendiri atau sudah berlisensi).
              </Label>
            </div>
            <input
              id={inputId}
              type="file"
              accept="audio/mpeg,.mp3"
              className="sr-only"
              disabled={!rightsConfirmed || uploading}
              onChange={(event) => {
                void onFile(event.currentTarget.files?.[0])
                event.currentTarget.value = ''
              }}
            />
            {rightsConfirmed ? (
              <Button asChild variant="outline" aria-disabled={uploading}>
                <label htmlFor={inputId} className="cursor-pointer">
                  {uploading ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Music aria-hidden="true" />
                  )}
                  {uploading ? 'Mengunggah…' : 'Unggah musik'}
                </label>
              </Button>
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
        if (!result.ok) throw new Error(MEDIA_ERRORS[result.code])
        await router.invalidate()
        toast.success(`${label === 'foto' ? 'Foto' : 'Musik'} berhasil dihapus.`)
      }}
    />
  )
}
