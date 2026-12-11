// Which Better Auth endpoints are reachable over HTTP (/api/auth/*). Server-only.
//
// Better Auth mounts many endpoints (admin set-password/set-role/ban, update-user, …). The app
// calls only the four below from the browser; admin and customer changes go through our own
// server functions, which check roles and write the audit log. Everything else answers 404,
// so a stolen session cannot use Better Auth's endpoints to skip those checks.

const BROWSER_AUTH_ENDPOINTS: ReadonlyArray<{ method: string; path: string }> = [
  { method: 'POST', path: '/api/auth/sign-in/email' },
  { method: 'POST', path: '/api/auth/sign-out' },
  { method: 'POST', path: '/api/auth/reset-password' },
  { method: 'GET', path: '/api/auth/get-session' },
]

export function isBrowserAuthEndpoint(method: string, pathname: string) {
  return BROWSER_AUTH_ENDPOINTS.some(
    (endpoint) => endpoint.method === method && endpoint.path === pathname,
  )
}
