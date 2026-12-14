import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { findActiveGuestByKey } from '@/features/guests/guests.service'
import { resolveInvitationMedia } from '@/features/media/media.service'
import { getRsvpAnswer } from '@/features/rsvp/rsvp.service'
import { getGuestWish } from '@/features/wishes/wishes.service'
import { requireCustomer } from '@/server/auth-guard'
import { env } from '@/server/env'
import { checkPublicReadRateLimit } from '@/server/rate-limit'
import {
  changeSlugSchema,
  changeThemeSchema,
  invitationIdSchema,
  publicSlugSchema,
  saveDraftSchema,
  setLinkExpirySchema,
} from './invitations.schema'
import {
  changeSlug,
  changeTheme,
  getDraftPreview,
  getEditorState,
  getPublicInvitationBySlug,
  InvitationError,
  publishInvitation,
  saveDraft,
  setLinkExpiryDays,
  unpublishInvitation,
} from './invitations.service'

/**
 * Public (no sign-in): what a guest may see at `/$weddingSlug` or `/$weddingSlug/$guestKey`,
 * with the media it uses. The guest is looked up only after the eligibility function allowed
 * the invitation, and only among that invitation's guests.
 */
export const getPublicInvitation = createServerFn({ method: 'GET' })
  .validator(publicSlugSchema)
  .handler(async ({ data }) => {
    const allowed = await checkPublicReadRateLimit({
      // Only a counting key; never stored or logged.
      ip: getRequestHeaders().get('cf-connecting-ip'),
      scope: 'page',
      limiter: env.PUBLIC_PAGE_LIMITER,
    })
    // Says nothing about the invitation: the same answer for every slug.
    if (!allowed) return { state: 'busy' as const }
    const result = await getPublicInvitationBySlug(data.slug, new Date())
    if (result.state !== 'available') return result
    const { invitationId, ...visible } = result
    // Internal ids stay on the server; guests get the content and media URLs only.
    const media = await resolveInvitationMedia({ invitationId, content: visible.content })
    const found = data.guestKey
      ? await findActiveGuestByKey({ invitationId, guestKey: data.guestKey })
      : null
    // The guest's own name, limit and answer only; ids stay on the server.
    const guest = found
      ? {
          displayName: found.name,
          maxAttendees: found.maxAttendees,
          rsvp: await getRsvpAnswer(found.id),
          wish: await getGuestWish(found.id),
        }
      : null
    return { ...visible, media, guest }
  })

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

// ---------------------------------------------------------------------------------------
// Customer editor (M7): always the signed-in customer's own invitation.
// ---------------------------------------------------------------------------------------

type ActionResult<T extends object> =
  | ({ ok: true } & T)
  | { ok: false; code: InvitationError['code']; issues: string[] }

/** Expected refusals become a typed result the UI can show; anything else stays an error. */
async function runAction<T extends object>(action: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, ...(await action()) }
  } catch (error) {
    if (error instanceof InvitationError) {
      return { ok: false, code: error.code, issues: error.issues }
    }
    throw error
  }
}

export const getEditorStateFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(async () => {
    const state = await getEditorState({ ownerId: customer.id, now: new Date() })
    // Built on the server: the browser origin is not known while rendering on the server.
    return { ...state, publicUrl: `${env.BETTER_AUTH_URL}/${state.slug}` }
  })
})

export const saveDraftFn = createServerFn({ method: 'POST' })
  .validator(saveDraftSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(() => saveDraft({ ownerId: customer.id, ...data }))
  })

export const changeThemeFn = createServerFn({ method: 'POST' })
  .validator(changeThemeSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => {
      await changeTheme({ ownerId: customer.id, themeId: data.themeId })
      return {}
    })
  })

export const changeSlugFn = createServerFn({ method: 'POST' })
  .validator(changeSlugSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => {
      await changeSlug({ ownerId: customer.id, slug: data.slug })
      return {}
    })
  })

export const setLinkExpiryFn = createServerFn({ method: 'POST' })
  .validator(setLinkExpirySchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => {
      await setLinkExpiryDays({ ownerId: customer.id, days: data.days, now: new Date() })
      return {}
    })
  })

/** The draft rendered like the public page, for the owner only. */
export const getDraftPreviewFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(async () => {
    const { invitationId, ...preview } = await getDraftPreview({ ownerId: customer.id })
    const media = await resolveInvitationMedia({ invitationId, content: preview.content })
    return { ...preview, media }
  })
})
