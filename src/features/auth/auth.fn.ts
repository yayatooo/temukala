import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { getSessionUser } from '@/server/auth-guard'
import { passwordLinkSchema } from './auth.schema'
import { findPasswordLinkEmail } from './auth.service'

/** The signed-in user (or null). Used by route guards; server functions still check on their own. */
export const getCurrentUser = createServerFn({ method: 'GET' }).handler(async () => {
  return getSessionUser(getRequestHeaders())
})

/** Email for a still-valid invite/reset link, or null when the link is invalid or expired. */
export const getPasswordLink = createServerFn({ method: 'GET' })
  .validator(passwordLinkSchema)
  .handler(async ({ data }) => {
    const email = await findPasswordLinkEmail(data.token)
    return email ? { email } : null
  })
