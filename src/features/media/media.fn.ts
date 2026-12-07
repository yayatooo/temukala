// Customer-only server functions for their own media (M6). Every handler starts with
// requireCustomer; ownership is enforced in the service queries (rows of their invitation).
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { requireCustomer } from '@/server/auth-guard'
import { mediaIdSchema, requestUploadSchema } from './media.schema'
import { confirmUpload, deleteMedia, listMedia, MediaError, requestUpload } from './media.service'

type MediaActionError = { ok: false; code: MediaError['code'] }

/** Expected refusals become a typed result the UI can show; anything else stays an error. */
async function runAction<T extends object>(
  action: () => Promise<T>,
): Promise<({ ok: true } & T) | MediaActionError> {
  try {
    return { ok: true, ...(await action()) }
  } catch (error) {
    if (error instanceof MediaError) return { ok: false, code: error.code }
    throw error
  }
}

export const listMediaFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(() => listMedia({ ownerId: customer.id, now: new Date() }))
})

/** Step 1: a short-lived upload URL for one file. */
export const requestUploadFn = createServerFn({ method: 'POST' })
  .validator(requestUploadSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(() => requestUpload({ ownerId: customer.id, upload: data, now: new Date() }))
  })

/** Step 3 (after the browser uploaded to R2): verify the stored file. */
export const confirmUploadFn = createServerFn({ method: 'POST' })
  .validator(mediaIdSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => ({
      item: await confirmUpload({ ownerId: customer.id, mediaId: data.mediaId, now: new Date() }),
    }))
  })

export const deleteMediaFn = createServerFn({ method: 'POST' })
  .validator(mediaIdSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => {
      await deleteMedia({ ownerId: customer.id, mediaId: data.mediaId })
      return {}
    })
  })
