import { isRedirect, redirect } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import { SECURITY_HEADERS, withSecurityHeaders } from './security-headers'

const START_SOURCE: Record<string, string> = import.meta.glob('/src/start.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('withSecurityHeaders', () => {
  it('adds the security headers and keeps status and body', async () => {
    const response = withSecurityHeaders(new Response('halo', { status: 201 }), '/')
    expect(response.status).toBe(201)
    expect(await response.text()).toBe('halo')
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(response.headers.get(name)).toBe(value)
    }
    // Framing only by our own pages (the catalog's phone mockup): no clickjacking.
    expect(response.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'self'")
  })

  it('reports (not yet enforces) a full policy that allows only this site and R2 uploads', () => {
    const policy = withSecurityHeaders(new Response(''), '/').headers.get(
      'Content-Security-Policy-Report-Only',
    )
    expect(policy).toContain("default-src 'self'")
    // No other script origin (e.g. `*` or `https:`) may slip in before the policy is enforced.
    expect(policy?.split('; ').find((part) => part.startsWith('script-src'))).toBe(
      "script-src 'self' 'unsafe-inline'",
    )
    expect(policy).toContain("connect-src 'self' https://*.r2.cloudflarestorage.com")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("frame-ancestors 'self'")
  })

  it('works on responses with frozen headers (redirects)', () => {
    const redirect = Response.redirect('http://localhost:3000/login', 307)
    const response = withSecurityHeaders(redirect, '/dashboard')
    expect(response.status).toBe(307)
    expect(response.headers.get('Location')).toBe('http://localhost:3000/login')
    expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN')
  })

  it("keeps TanStack's redirect marker, so server functions can still redirect", () => {
    const response = withSecurityHeaders(redirect({ to: '/login' }), '/_serverFn/x')
    expect(isRedirect(response)).toBe(true)
    expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN')
  })

  it.each([
    '/dashboard',
    '/dashboard/guests',
    '/admin',
    '/admin/customers/abc',
    '/invite/abc',
    '/_serverFn/x',
  ])('never lets %s be stored by a browser or cache', (path) => {
    const cached = new Response('', { headers: { 'Cache-Control': 'public, max-age=60' } })
    expect(withSecurityHeaders(cached, path).headers.get('Cache-Control')).toBe('private, no-store')
  })

  it("keeps a public page's own caching and a stricter value it set", () => {
    const page = new Response('', {
      headers: { 'Cache-Control': 'public, max-age=60', 'Referrer-Policy': 'no-referrer' },
    })
    // Not a private prefix, only similar.
    const response = withSecurityHeaders(page, '/dashboard-sabil')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60')
    expect(response.headers.get('Referrer-Policy')).toBe('no-referrer')
  })
})

describe('src/start.ts', () => {
  it('runs the CSRF check and the security headers on every request', () => {
    // Creating src/start.ts turns off TanStack's default CSRF middleware: it must be listed.
    const source = Object.values(START_SOURCE)[0] ?? ''
    expect(source).toMatch(/requestMiddleware: \[securityHeadersMiddleware, csrfMiddleware\]/)
    expect(source).toContain("filter: (ctx) => ctx.handlerType === 'serverFn'")
  })
})
