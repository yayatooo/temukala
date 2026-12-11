import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'
import { withSecurityHeaders } from '@/server/security-headers'

// TanStack Start adds this CSRF check by default only while src/start.ts does not exist:
// keep it, or server functions accept cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
})

const securityHeadersMiddleware = createMiddleware().server(async ({ next, pathname }) => {
  const result = await next()
  return { ...result, response: withSecurityHeaders(result.response, pathname) }
})

export const startInstance = createStart(() => ({
  // Headers first, so the CSRF check's own 403 gets them too.
  requestMiddleware: [securityHeadersMiddleware, csrfMiddleware],
}))
