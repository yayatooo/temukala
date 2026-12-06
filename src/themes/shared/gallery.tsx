import type { ResolvedMedia } from '../types'

/** Photo grid. Explicit sizes prevent layout shift; photos below the fold load lazily. */
export function Gallery({ photos }: { photos: ResolvedMedia[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {photos.map((photo, index) => (
        <img
          // biome-ignore lint/suspicious/noArrayIndexKey: the same photo may appear twice; display-only
          key={index}
          src={photo.url}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-2xl object-cover"
        />
      ))}
    </div>
  )
}
