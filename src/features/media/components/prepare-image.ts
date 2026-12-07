// Browser only: shrink a photo before upload so it fits the pilot limits and loads fast.
import { MEDIA_LIMITS } from '../media.schema'

export type PreparedImage = {
  blob: Blob
  mime: 'image/webp' | 'image/jpeg'
  width: number
  height: number
}

export class UnsupportedImageError extends Error {}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * Longest side at most `imageMaxSide`, encoded as WebP (or JPEG where the browser cannot
 * encode WebP). Throws UnsupportedImageError for files the browser cannot decode (e.g. HEIC).
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new UnsupportedImageError(file.name)
  }
  const scale = Math.min(1, MEDIA_LIMITS.imageMaxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new UnsupportedImageError(file.name)
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  // Browsers that cannot encode WebP silently return PNG: fall back to JPEG then.
  const webp = await toBlob(canvas, 'image/webp', 0.82)
  if (webp && webp.type === 'image/webp') return { blob: webp, mime: 'image/webp', width, height }
  const jpeg = await toBlob(canvas, 'image/jpeg', 0.85)
  if (!jpeg) throw new UnsupportedImageError(file.name)
  return { blob: jpeg, mime: 'image/jpeg', width, height }
}
