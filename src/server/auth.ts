// Better Auth instance (ADR: "Use Better Auth for authentication"). Server-only.
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins'
import { defaultAc } from 'better-auth/plugins/admin/access'
import { hashPasswordKey, verifyPasswordKey } from '@/features/auth/password-hash'
import { PASSWORD_KEY_LENGTH } from '@/features/auth/password-key'
import { getDb } from './db'
import { env } from './env'
import * as schema from './schema'

export const ROLES = { admin: 'admin', customer: 'customer' } as const
export type Role = (typeof ROLES)[keyof typeof ROLES]

// Least privilege: admins manage users and sessions but cannot impersonate; customers get
// no admin permissions. Any other role is rejected by the admin plugin.
const accessRoles = {
  [ROLES.admin]: defaultAc.newRole({
    user: [
      'create',
      'list',
      'set-role',
      'ban',
      'delete',
      'set-password',
      'set-email',
      'get',
      'update',
    ],
    session: ['list', 'revoke', 'delete'],
  }),
  [ROLES.customer]: defaultAc.newRole({ user: [], session: [] }),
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
