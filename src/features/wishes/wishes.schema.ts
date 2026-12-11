// Wish rules shared by the public form, the server, and the customer's page (M10).
import { z } from 'zod'

export const WISH_LIMITS = {
  nameMax: 60,
  messageMax: 500,
  /**
   * Visible wishes per invitation (spam and quota guard). Hidden ones do not count, so a
   * customer can clean up spam and make room (ADR 0017).
   */
  perInvitation: 1000,
  /** Wishes per page on the public invitation. */
  pageSize: 20,
} as const

/** No control characters; at most one empty line in a row (keeps spam blocks short). */
function cleanMessage(text: string) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n]/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** One line, single spaces. */
function cleanName(text: string) {
  return text
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const wishNameSchema = z
  .string()
  .transform(cleanName)
  .pipe(
    z
      .string()
      .min(1, 'Isi nama Anda terlebih dahulu.')
      .max(WISH_LIMITS.nameMax, `Nama maksimal ${WISH_LIMITS.nameMax} karakter.`),
  )

export const wishMessageSchema = z
  .string()
  .transform(cleanMessage)
  .pipe(
    z
      .string()
      .min(1, 'Tulis ucapan terlebih dahulu.')
      .max(WISH_LIMITS.messageMax, `Ucapan maksimal ${WISH_LIMITS.messageMax} karakter.`),
  )

/**
 * A wish from the public page. With `guestKey` (personal link) the name comes from the guest
 * list and `name` is ignored; without it (general link) `name` is required. `website` is a
 * honeypot: people never see it, so a filled one means a bot.
 */
export const submitWishSchema = z
  .object({
    slug: z.string().min(1).max(100),
    guestKey: z.string().min(1).max(200).optional(),
    name: z.string().max(200).optional(),
    message: wishMessageSchema,
    website: z.string().max(500).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.guestKey) return
    const name = wishNameSchema.safeParse(value.name ?? '')
    if (!name.success) {
      ctx.addIssue({
        code: 'custom',
        path: ['name'],
        message: name.error.issues[0]?.message ?? 'Isi nama Anda.',
      })
    }
  })
export type SubmitWishInput = z.infer<typeof submitWishSchema>

/** Next page of the public list: the last wish already shown. */
export const listWishesSchema = z.object({
  slug: z.string().min(1).max(100),
  before: z
    .object({
      // A JavaScript date's range in ms: larger values would make an invalid Date.
      createdAt: z.number().int().min(0).max(8.64e15),
      id: z.string().min(1).max(100),
    })
    .optional(),
})

export const setWishHiddenSchema = z.object({
  wishId: z.string().min(1).max(100),
  hidden: z.boolean(),
})

/** `/dashboard/wishes` search params. */
export const wishListSearchSchema = z.object({
  view: z.enum(['visible', 'hidden']).optional().catch(undefined),
})
export type WishListSearch = z.infer<typeof wishListSearchSchema>

export type WishErrorCode = 'unavailable' | 'rate_limited' | 'limit_reached' | 'not_found'

/** What every guest sees of a wish. */
export type PublicWish = { id: string; name: string; message: string; createdAt: Date }
