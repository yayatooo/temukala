// Public (no sign-in): the site's public base URL, for absolute Open Graph image links on the
// marketing pages. Returns configuration only, nothing about any user or invitation.
import { createServerFn } from '@tanstack/react-start'
import { env } from '@/server/env'

export const getSiteUrl = createServerFn({ method: 'GET' }).handler(async () => ({
  // No trailing slash, so paths join as `${siteUrl}/og-brand.png`.
  siteUrl: env.BETTER_AUTH_URL.replace(/\/+$/, ''),
}))
