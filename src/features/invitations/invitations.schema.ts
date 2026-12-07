// Invitation rules shared by the server and the UI (editor in M7).
import { z } from 'zod'
import { invitationContentSchema } from '@/features/content/content.schema'
import { LINK_EXPIRY_DAYS } from '@/features/content/event-time'
import { RESERVED_SLUGS } from '@/shared/constants'

// ADR: wedding slug policy.
export const SLUG_LENGTH = { min: 3, max: 60 } as const
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Lowercase, strip accents, turn anything else into single hyphens. */
export function normalizeSlug(input: string) {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // combining accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_LENGTH.max)
    .replace(/-+$/g, '')
}

const reserved: readonly string[] = RESERVED_SLUGS

export const slugSchema = z
  .string()
  .min(SLUG_LENGTH.min, `Alamat minimal ${SLUG_LENGTH.min} karakter.`)
  .max(SLUG_LENGTH.max, `Alamat maksimal ${SLUG_LENGTH.max} karakter.`)
  .regex(SLUG_PATTERN, 'Gunakan huruf kecil, angka, dan tanda hubung.')
  .refine((slug) => !reserved.includes(slug), 'Alamat ini tidak dapat digunakan.')

export const linkExpiryDaysSchema = z
  .number()
  .int()
  .min(LINK_EXPIRY_DAYS.min)
  .max(LINK_EXPIRY_DAYS.max)

export const invitationIdSchema = z.object({ invitationId: z.string().min(1).max(100) })

export const publicSlugSchema = z.object({
  slug: z.string().min(1).max(100),
  /** Personal link (`/$weddingSlug/$guestKey`, M8); only personalizes, never authorizes. */
  guestKey: z.string().min(1).max(200).optional(),
})

// Editor (M7). The invitation is always the signed-in customer's own; no id is sent.

export const saveDraftSchema = z.object({
  content: invitationContentSchema,
  /** The draft revision the editor started from (see draft_revision). */
  baseRevision: z.number().int().min(0),
})

export const changeThemeSchema = z.object({ themeId: z.string().min(1).max(50) })

export const changeSlugSchema = z.object({ slug: slugSchema })

export const setLinkExpirySchema = z.object({ days: linkExpiryDaysSchema })
