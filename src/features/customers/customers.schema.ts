// Admin customer management (M5): inputs shared by the admin UI and server functions.
import { z } from 'zod'
import { slugSchema } from '@/features/invitations/invitations.schema'
import { SEARCH_QUERY_MAX_LENGTH } from '@/shared/constants'

export const CUSTOMER_NAME_MAX = 100

const customerNameSchema = z
  .string()
  .trim()
  .min(1, 'Nama wajib diisi.')
  .max(CUSTOMER_NAME_MAX, `Nama maksimal ${CUSTOMER_NAME_MAX} karakter.`)

/**
 * Last day of free pilot access (`YYYY-MM-DD`, inclusive, WIB), or empty for no end.
 * Stored as the end of that day (see customers.service.ts).
 */
const accessEndsOnSchema = z.union([z.literal(''), z.iso.date('Tanggal tidak valid.')])

export const createCustomerSchema = z.object({
  name: customerNameSchema,
  email: z.string().trim().toLowerCase().pipe(z.email('Format email tidak valid.')),
  slug: slugSchema,
  themeId: z.string().min(1, 'Pilih tema.').max(50),
  accessEndsOn: accessEndsOnSchema,
})
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>

export const customerIdSchema = z.object({ customerId: z.string().min(1).max(100) })

export const renameCustomerSchema = customerIdSchema.extend({ name: customerNameSchema })

export const setCustomerSuspendedSchema = customerIdSchema.extend({ suspended: z.boolean() })

export const setInvitationSuspendedSchema = z.object({
  invitationId: z.string().min(1).max(100),
  suspended: z.boolean(),
})

export const deleteInvitationDataSchema = z.object({
  invitationId: z.string().min(1).max(100),
  /** The invitation's address, typed by the admin to confirm. */
  confirmSlug: z.string().max(100),
})

export const setInvitationAccessSchema = z.object({
  invitationId: z.string().min(1).max(100),
  accessEndsOn: accessEndsOnSchema,
})

export const customerSearchSchema = z.object({
  q: z.string().trim().max(SEARCH_QUERY_MAX_LENGTH).optional().catch(undefined),
  /** Opens the "Tambah customer" dialog (links from the admin home and the old page). */
  create: z.boolean().optional().catch(undefined),
})
