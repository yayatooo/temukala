import { createFileRoute } from '@tanstack/react-router'
import { auth } from '@/server/auth'
import { isBrowserAuthEndpoint } from '@/server/auth-http'

// Better Auth endpoints the browser uses (sign-in, sign-out, reset-password, session).
// Every other Better Auth path answers 404: see src/server/auth-http.ts.
function handleAuthRequest(request: Request) {
  if (!isBrowserAuthEndpoint(request.method, new URL(request.url).pathname)) {
    return new Response('Not Found', { status: 404 })
  }
  return auth.handler(request)
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => handleAuthRequest(request),
      POST: ({ request }) => handleAuthRequest(request),
    },
  },
})
