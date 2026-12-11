// Better Auth instance (ADR: "Use Better Auth for authentication"). Server-only.
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { admin } from 'better-auth/plugins'
import { defaultAc } from 'better-auth/plugins/admin/access'
import { hashPasswordKey, verifyPasswordKey } from '@/features/auth/password-hash'
import { isPasswordKey, PASSWORD_KEY_LENGTH } from '@/features/auth/password-key'
import { ROLES, type Role } from '@/features/auth/roles'
import { getDb } from './db'
import { env } from './env'
import * as schema from './schema'

export { ROLES, type Role }

// Least privilege: admins may only create, list, read and ban users and manage sessions; no
// impersonation, role, password or profile changes (those go through our audited server
// functions). Customers get no admin permissions. Any other role is rejected by the plugin.
// Over HTTP, admin endpoints are not reachable at all (src/server/auth-http.ts).
const accessRoles = {
  [ROLES.admin]: defaultAc.newRole({
    // No 'set-email': the email salts the browser-side key, so changing it silently breaks the
    // password. Add it back with a "change email + issue reset link" flow.
    user: ['create', 'list', 'ban', 'get'],
    session: ['list', 'revoke'],
  }),
  [ROLES.customer]: defaultAc.newRole({ user: [], session: [] }),
}

// Body fields that must carry a browser-derived key (see the hashing ADR), per endpoint.
const PASSWORD_KEY_FIELDS: Record<string, string[]> = {
  '/sign-in/email': ['password'],
  '/reset-password': ['newPassword'],
  '/change-password': ['currentPassword', 'newPassword'],
  '/admin/set-user-password': ['newPassword'],
  '/admin/create-user': ['password'],
}

/**
 * Rejects anything that is not a derived key before Better Auth looks up the user.
 * Sign-in answers exactly like a wrong password, so the response never reveals whether an
 * email has an account (a non-key input used to throw in the hasher for unknown users only).
 */
const rejectNonKeyPasswords = createAuthMiddleware(async (ctx) => {
  const fields = PASSWORD_KEY_FIELDS[ctx.path]
  if (!fields) return
  for (const field of fields) {
    const value = readField(ctx.body, field)
    if (value === undefined) continue // missing fields are handled by Better Auth's own validation
    if (typeof value === 'string' && isPasswordKey(value)) continue
    if (ctx.path === '/sign-in/email') {
      // Same body (and key order) as Better Auth's own wrong-password error.
      throw new APIError('UNAUTHORIZED', {
        message: 'Invalid email or password',
        code: 'INVALID_EMAIL_OR_PASSWORD',
      })
    }
    throw new APIError('BAD_REQUEST', { message: 'Invalid password', code: 'INVALID_PASSWORD' })
  }
})

function readField(body: unknown, field: string): unknown {
  if (typeof body !== 'object' || body === null) return undefined
  return Reflect.get(body, field)
}

const ONE_HOUR = 60 * 60
const ONE_DAY = 24 * ONE_HOUR

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(getDb(), { provider: 'sqlite', schema }),
  telemetry: { enabled: false },
  emailAndPassword: {
    enabled: true,
    // Accounts are created by the admin only.
    disableSignUp: true,
    // The server only ever receives the 64-char derived key, never a raw password.
    minPasswordLength: PASSWORD_KEY_LENGTH,
    maxPasswordLength: PASSWORD_KEY_LENGTH,
    resetPasswordTokenExpiresIn: ONE_HOUR,
    revokeSessionsOnPasswordReset: true,
    password: {
      hash: (passwordKey) => hashPasswordKey(env.PASSWORD_PEPPER, passwordKey),
      verify: ({ hash, password }) => verifyPasswordKey(env.PASSWORD_PEPPER, hash, password),
    },
  },
  // Invite/reset tokens are stored as SHA-256 hashes, never in plain text.
  verification: { storeIdentifier: 'hashed' },
  hooks: { before: rejectNonKeyPasswords },
  session: {
    expiresIn: 7 * ONE_DAY,
    updateAge: ONE_DAY,
    // Off so suspension and sign-out take effect on the next request.
    cookieCache: { enabled: false },
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/reset-password': { window: 60, max: 5 },
    },
  },
  advanced: {
    ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
  },
  // No tanstackStartCookies plugin: sign-in/out go through the /api/auth handler from the
  // browser, which sets cookies on its own response. Add it only if a server function ever
  // needs to call auth.api.signIn* directly.
  plugins: [
    admin({
      roles: accessRoles,
      defaultRole: ROLES.customer,
      adminRoles: [ROLES.admin],
    }),
  ],
})
