// Media rules shared by the browser (resize, early checks) and the server (the real checks).
// Pilot limits per invitation (Yato, 2026-12-07; ADR 0014).
import { z } from 'zod'

const MB = 1024 * 1024

export const MEDIA_LIMITS = {
  /** Photos stored per invitation (cover + couple + 24 gallery, with room to replace). */
  images: 40,
  imageBytes: 2 * MB,
  /** The browser resizes photos so the longest side is at most this. */
  imageMaxSide: 2048,
  audios: 1,
  audioBytes: 10 * MB,
  totalBytes: 100 * MB,
} as const

// PNG only for transparent images when the browser cannot encode WebP (Safari; P13).
export const IMAGE_MIME_TYPES = ['image/webp', 'image/jpeg', 'image/png'] as const
export const AUDIO_MIME_TYPES = ['audio/mpeg'] as const

export type MediaKind = 'image' | 'audio'

const imageRequestSchema = z.object({
  kind: z.literal('image'),
  mime: z.enum(IMAGE_MIME_TYPES),
  size: z.number().int().min(1).max(MEDIA_LIMITS.imageBytes, 'Foto maksimal 2 MB.'),
  width: z.number().int().min(1).max(MEDIA_LIMITS.imageMaxSide),
  height: z.number().int().min(1).max(MEDIA_LIMITS.imageMaxSide),
})

const audioRequestSchema = z.object({
  kind: z.literal('audio'),
  mime: z.enum(AUDIO_MIME_TYPES),
  size: z.number().int().min(1).max(MEDIA_LIMITS.audioBytes, 'Musik maksimal 10 MB.'),
  /** Required: the customer confirms they may use this music. */
  rightsConfirmed: z.literal(true, 'Centang pernyataan hak penggunaan musik.'),
})

export const requestUploadSchema = z.discriminatedUnion('kind', [
  imageRequestSchema,
  audioRequestSchema,
])
export type RequestUploadInput = z.infer<typeof requestUploadSchema>

export const mediaIdSchema = z.object({ mediaId: z.string().min(1).max(100) })
