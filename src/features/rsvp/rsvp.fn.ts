// Public RSVP (M9). No account: the guest's personal link key is the credential (ADR 0015),
// and requests are rate-limited before any database work (ADR: rate-limit public RSVP).
import { createServerFn } from '@tanstack/react-start'
import { env } from '@/server/env'
import { submitRsvpSchema } from './rsvp.schema'
import { checkRsvpRateLimit, RsvpError, submitRsvp } from './rsvp.service'

export const submitRsvpFn = createServerFn({ method: 'POST' })
  .validator(submitRsvpSchema)
  .handler(async ({ data }) => {
    try {
      await checkRsvpRateLimit({
        slug: data.slug,
        guestKey: data.guestKey,
        limiters: { guest: env.RSVP_GUEST_LIMITER, invitation: env.RSVP_INVITATION_LIMITER },
      })
      const answer = await submitRsvp({ ...data, now: new Date() })
      return { ok: true as const, answer }
    } catch (error) {
      if (error instanceof RsvpError) return { ok: false as const, code: error.code }
      throw error
    }
  })
