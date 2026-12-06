import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { requireCustomer } from '@/server/auth-guard'
import { invitationIdSchema, publicSlugSchema } from './invitations.schema'
import {
  getPublicInvitationBySlug,
  InvitationError,
  publishInvitation,
  unpublishInvitation,
} from './invitations.service'

/** Public (no sign-in): what a guest may see at `/$weddingSlug`. */
export const getPublicInvitation = createServerFn({ method: 'GET' })
  .validator(publicSlugSchema)
  .handler(({ data }) => getPublicInvitationBySlug(data.slug, new Date()))

type PublishResult = { ok: true } | { ok: false; code: InvitationError['code']; issues: string[] }

/** Customer only; publishes their own invitation. Used by the editor (M7). */
export const publishInvitationFn = createServerFn({ method: 'POST' })
  .validator(invitationIdSchema)
  .handler(async ({ data }): Promise<PublishResult> => {
    const customer = await requireCustomer(getRequestHeaders())
    try {
      await publishInvitation({
        invitationId: data.invitationId,
        ownerId: customer.id,
        now: new Date(),
      })
      return { ok: true }
    } catch (error) {
      if (error instanceof InvitationError) {
        return { ok: false, code: error.code, issues: error.issues }
      }
      throw error
    }
  })

/** Customer only; takes their own invitation offline. */
export const unpublishInvitationFn = createServerFn({ method: 'POST' })
  .validator(invitationIdSchema)
  .handler(async ({ data }): Promise<PublishResult> => {
    const customer = await requireCustomer(getRequestHeaders())
    try {
      await unpublishInvitation({ invitationId: data.invitationId, ownerId: customer.id })
      return { ok: true }
    } catch (error) {
      if (error instanceof InvitationError) {
        return { ok: false, code: error.code, issues: error.issues }
      }
      throw error
    }
  })
