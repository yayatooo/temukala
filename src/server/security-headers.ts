// Security headers added to every response the Worker sends (src/start.ts). Server-only.
//
// - Framing: only our own pages may frame us (the theme catalog shows /themes/<id>?embed=true
//   in a phone mockup). Stops clickjacking of the dashboard and admin.
// - Referrer: other sites see only our origin, never a path. Invite and guest links carry
//   secrets in the path.
// - HSTS: browsers ignore it over plain http (local dev), so it is safe to always send.
// - Private pages are never stored by the browser or a shared cache.
// A full Content-Security-Policy (scripts, R2 upload origin) is a P13 task.

// `/invite/<token>` shows the account email for a secret link.
const PRIVATE_PATH_PREFIXES = ['/dashboard', '/admin', '/invite', '/_serverFn']

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': "frame-ancestors 'self'",
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000',
}

function isPrivatePath(pathname: string) {
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

function setSecurityHeaders(headers: Headers, pathname: string) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    // A route that already set a stricter value (e.g. its own CSP) keeps it.
    if (!headers.has(name)) headers.set(name, value)
  }
  if (isPrivatePath(pathname)) headers.set('Cache-Control', 'private, no-store')
}

/**
 * The response with the security headers set. In place when possible: TanStack marks its
 * redirects with an `options` property on the Response object, which a copy would lose.
 * Responses with frozen headers (`Response.redirect`) are copied, keeping that property.
 */
export function withSecurityHeaders(response: Response, pathname: string): Response {
  try {
    setSecurityHeaders(response.headers, pathname)
    return response
  } catch {
    const copy = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    })
    setSecurityHeaders(copy.headers, pathname)
    const redirectOptions: unknown = Reflect.get(response, 'options')
    if (redirectOptions !== undefined) Reflect.set(copy, 'options', redirectOptions)
    return copy
  }
}
