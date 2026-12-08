// Customer-only server functions for their own guest list (M8). Every handler starts with
// requireCustomer; ownership is enforced in the service queries (guests of their invitation).
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { getCoupleNames } from '@/features/content/content-display'
import {
  getEditorState,
  InvitationError,
  setShareMessage,
} from '@/features/invitations/invitations.service'
import { requireCustomer } from '@/server/auth-guard'
import { env } from '@/server/env'
import {
  guestIdSchema,
  guestInputSchema,
  setGuestArchivedSchema,
  shareMessageSchema,
  updateGuestSchema,
} from './guests.schema'
import {
  createGuest,
  deleteGuest,
  GuestError,
  getGuestSummary,
  listGuests,
  regenerateGuestLink,
  setGuestArchived,
  updateGuest,
} from './guests.service'

type GuestActionError = { ok: false; code: GuestError['code'] }

/** Expected refusals become a typed result the UI can show; anything else stays an error. */
async function runAction<T extends object>(
  action: () => Promise<T>,
): Promise<({ ok: true } & T) | GuestActionError> {
  try {
    return { ok: true, ...(await action()) }
  } catch (error) {
    if (error instanceof GuestError) return { ok: false, code: error.code }
    // The only invitation refusal reachable here: the customer has no invitation yet.
    if (error instanceof InvitationError) return { ok: false, code: 'no_invitation' }
    throw error
  }
}

/** The guest list plus what sharing needs: the invitation's address, state and couple names. */
export const listGuestsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(async () => {
    const { guests } = await listGuests({ ownerId: customer.id })
    const state = await getEditorState({ ownerId: customer.id, now: new Date() })
    return {
      guests,
      // Built on the server: the browser origin is not known while rendering on the server.
      invitationUrl: `${env.BETTER_AUTH_URL}/${state.slug}`,
      state: state.state,
      coupleNames: getCoupleNames(state.draft),
      shareMessage: state.shareMessage,
    }
  })
})

/** Guest and RSVP counts for the dashboard. */
export const getGuestSummaryFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(async () => ({ summary: await getGuestSummary({ ownerId: customer.id }) }))
})

export const createGuestFn = createServerFn({ method: 'POST' })
  .validator(guestInputSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => ({
      guest: await createGuest({ ownerId: customer.id, guest: data }),
    }))
  })

export const updateGuestFn = createServerFn({ method: 'POST' })
  .validator(updateGuestSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    const { guestId, ...input } = data
    return runAction(async () => ({
      guest: await updateGuest({ ownerId: customer.id, guestId, guest: input }),
    }))
  })

export const setGuestArchivedFn = createServerFn({ method: 'POST' })
  .validator(setGuestArchivedSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => ({
      guest: await setGuestArchived({ ownerId: customer.id, ...data, now: new Date() }),
    }))
  })

export const regenerateGuestLinkFn = createServerFn({ method: 'POST' })
  .validator(guestIdSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => ({
      guest: await regenerateGuestLink({ ownerId: customer.id, guestId: data.guestId }),
    }))
  })

export const deleteGuestFn = createServerFn({ method: 'POST' })
  .validator(guestIdSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => {
      await deleteGuest({ ownerId: customer.id, guestId: data.guestId })
      return {}
    })
  })

/** The message sent with every guest's link (M8a). Only the customer's own invitation. */
export const setShareMessageFn = createServerFn({ method: 'POST' })
  .validator(shareMessageSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(() => setShareMessage({ ownerId: customer.id, message: data.message }))
  })
