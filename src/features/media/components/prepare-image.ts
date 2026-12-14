// Browser only: shrink a photo before upload so it fits the pilot limits and loads fast.
import { MEDIA_LIMITS } from '../media.schema'

export type PreparedImage = {
  blob: Blob
  mime: 'image/webp' | 'image/jpeg' | 'image/png'
  width: number
  height: number
}

export class UnsupportedImageError extends Error {}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
}

/** Whether any pixel is not fully opaque (a JPEG would turn those pixels black). */
function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number) {
  const { data } = context.getImageData(0, 0, width, height)
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] !== 255) return true
  }
  return false
}

function drawScaled(bitmap: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context) context.drawImage(bitmap, 0, 0, width, height)
  return { canvas, context }
}

/**
 * Longest side at most `imageMaxSide`, encoded as WebP. Where the browser cannot encode WebP
 * (Safari): PNG for images with transparent pixels (a JPEG turns them black), shrunk until it
 * fits the photo size limit; JPEG otherwise. Throws UnsupportedImageError for files the browser
 * cannot decode (e.g. HEIC).
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new UnsupportedImageError(file.name)
  }
  try {
    const scale = Math.min(1, MEDIA_LIMITS.imageMaxSide / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const { canvas, context } = drawScaled(bitmap, width, height)
    if (!context) throw new UnsupportedImageError(file.name)

    // Browsers that cannot encode WebP silently return PNG instead.
    const webp = await toBlob(canvas, 'image/webp', 0.82)
    if (webp && webp.type === 'image/webp') return { blob: webp, mime: 'image/webp', width, height }

    if (hasTransparency(context, width, height)) {
      for (const shrink of [1, 0.8, 0.6, 0.45]) {
        const w = Math.max(1, Math.round(width * shrink))
        const h = Math.max(1, Math.round(height * shrink))
        const resized = shrink === 1 ? canvas : drawScaled(bitmap, w, h).canvas
        const png = await toBlob(resized, 'image/png', 1)
        if (png && png.size <= MEDIA_LIMITS.imageBytes) {
          return { blob: png, mime: 'image/png', width: w, height: h }
        }
      }
    }
    const jpeg = await toBlob(canvas, 'image/jpeg', 0.85)
    if (!jpeg) throw new UnsupportedImageError(file.name)
    return { blob: jpeg, mime: 'image/jpeg', width, height }
  } finally {
    bitmap.close()
  }
}
