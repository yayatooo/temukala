// Wishes (M10). Public: submit and list (eligibility + rate limit inside). Customer: their own
// invitation's wishes, hide / show again.
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { requireCustomer } from '@/server/auth-guard'
import { env } from '@/server/env'
import { checkPublicReadRateLimit } from '@/server/rate-limit'
import { listWishesSchema, setWishHiddenSchema, submitWishSchema } from './wishes.schema'
import {
  checkWishRateLimit,
  countOwnWishes,
  listOwnWishes,
  listPublicWishes,
  setWishHidden,
  submitWish,
  WishError,
} from './wishes.service'

type WishActionError = { ok: false; code: WishError['code'] }

/** Expected refusals become a typed result the UI can show; anything else stays an error. */
async function runAction<T extends object>(
  action: () => Promise<T>,
): Promise<({ ok: true } & T) | WishActionError> {
  try {
    return { ok: true, ...(await action()) }
  } catch (error) {
    if (error instanceof WishError) return { ok: false, code: error.code }
    throw error
  }
}

export const submitWishFn = createServerFn({ method: 'POST' })
  .validator(submitWishSchema)
  .handler(async ({ data }) => {
    const headers = getRequestHeaders()
    return runAction(async () => {
      const { bot } = await checkWishRateLimit({
        slug: data.slug,
        guestKey: data.guestKey,
        // Only a counting key; never stored or logged.
        ip: headers.get('cf-connecting-ip'),
        honeypot: data.website,
        limiters: {
          ip: env.WISH_IP_LIMITER,
          sender: env.WISH_SENDER_LIMITER,
          invitation: env.WISH_INVITATION_LIMITER,
        },
      })
      // A bot gets the same answer as a success and learns nothing.
      if (bot) return { wish: null }
      return {
        wish: await submitWish({
          slug: data.slug,
          guestKey: data.guestKey,
          name: data.name,
          message: data.message,
          honeypot: data.website,
          now: new Date(),
        }),
      }
    })
  })

export const listWishesFn = createServerFn({ method: 'GET' })
  .validator(listWishesSchema)
  .handler(async ({ data }) => {
    const allowed = await checkPublicReadRateLimit({
      // Only a counting key; never stored or logged.
      ip: getRequestHeaders().get('cf-connecting-ip'),
      scope: 'wishes',
      limiter: env.PUBLIC_PAGE_LIMITER,
    })
    if (!allowed) return { ok: false as const, code: 'rate_limited' as const }
    return runAction(() =>
      listPublicWishes({ slug: data.slug, before: data.before, now: new Date() }),
    )
  })

/** Visible / hidden counts for the dashboard. */
export const countOwnWishesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(async () => ({ counts: await countOwnWishes({ ownerId: customer.id }) }))
})

export const listOwnWishesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const customer = await requireCustomer(getRequestHeaders())
  return runAction(() => listOwnWishes({ ownerId: customer.id }))
})

export const setWishHiddenFn = createServerFn({ method: 'POST' })
  .validator(setWishHiddenSchema)
  .handler(async ({ data }) => {
    const customer = await requireCustomer(getRequestHeaders())
    return runAction(async () => {
      await setWishHidden({ ownerId: customer.id, ...data, now: new Date() })
      return {}
    })
  })
