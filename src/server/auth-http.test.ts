import { describe, expect, it } from 'vitest'
import { isBrowserAuthEndpoint } from './auth-http'

describe('Better Auth endpoints reachable over HTTP', () => {
  it.each([
    ['POST', '/api/auth/sign-in/email'],
    ['POST', '/api/auth/sign-out'],
    ['POST', '/api/auth/reset-password'],
    ['GET', '/api/auth/get-session'],
  ])('allows %s %s (used by the browser)', (method, path) => {
    expect(isBrowserAuthEndpoint(method, path)).toBe(true)
  })

  it.each([
    // Would let a stolen admin session take over accounts without our checks or audit log.
    ['POST', '/api/auth/admin/set-user-password'],
    ['POST', '/api/auth/admin/set-role'],
    ['POST', '/api/auth/admin/ban-user'],
    ['GET', '/api/auth/admin/list-users'],
    ['POST', '/api/auth/admin/impersonate-user'],
    // Customers rename only through the admin (audited); sign-up is admin-only.
    ['POST', '/api/auth/update-user'],
    ['POST', '/api/auth/sign-up/email'],
    ['POST', '/api/auth/change-email'],
    // Right path, wrong method; a look-alike path.
    ['GET', '/api/auth/sign-in/email'],
    ['POST', '/api/auth/sign-in/email/'],
  ])('blocks %s %s', (method, path) => {
    expect(isBrowserAuthEndpoint(method, path)).toBe(false)
  })
})
