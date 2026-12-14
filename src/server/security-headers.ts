// Security headers added to every response the Worker sends (src/start.ts). Server-only.
//
// - Framing: only our own pages may frame us (the theme catalog shows /themes/<id>?embed=true
//   in a phone mockup). Stops clickjacking of the dashboard and admin.
// - Referrer: other sites see only our origin, never a path. Invite and guest links carry
//   secrets in the path.
// - HSTS: browsers ignore it over plain http (local dev), so it is safe to always send.
// - Private pages are never stored by the browser or a shared cache.
// - A full Content-Security-Policy runs in report-only mode for the pilot (P13): violations show
//   in the browser console without blocking anything; enforce it once UAT shows none.
//   Scripts and styles allow 'unsafe-inline' because the SSR hydration data and theme styles are
//   inline (no nonce support yet); everything else is limited to this site, plus the R2 origin
//   the browser uploads to with presigned URLs.

// `/invite/<token>` shows the account email for a secret link.
const PRIVATE_PATH_PREFIXES = ['/dashboard', '/admin', '/invite', '/_serverFn']

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.r2.cloudflarestorage.com",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  // Enforced already: framing only (clickjacking). The full policy below only reports for now.
  'Content-Security-Policy': "frame-ancestors 'self'",
  'Content-Security-Policy-Report-Only': CONTENT_SECURITY_POLICY,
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
