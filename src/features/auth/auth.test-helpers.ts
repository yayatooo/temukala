// Test helpers for auth tests (not production code; only imported by *.test.ts).
import { auth } from '@/server/auth'
import { createPasswordLink } from './auth.service'
import { derivePasswordKey } from './password-key'

export const PASSWORD = 'rahasia-kita-123'

/**
 * Budget for test files that run real scrypt with production parameters (~0.7 s per
 * derivation in workerd). Set per file with `vi.setConfig`, only where scrypt runs; other
 * files keep the default timeout. Covers CPU contention, not flakiness: assertions are
 * unchanged and nothing is retried.
 */
export const SCRYPT_TEST_TIMEOUT_MS = 15_000

/** Audit actor for links created by tests. */
export const SYSTEM = { type: 'system' } as const

/** Better Auth error codes asserted in tests, so a rejection for the wrong reason fails. */
export const authError = (code: string) => ({ body: { code } })

export async function createUser(email: string, role: 'admin' | 'customer' = 'customer') {
  const { user } = await auth.api.createUser({ body: { email, name: email, role } })
  return user
}

// scrypt is slow by design; derive each (email, password) once per test file so parallel
// runs do not hit the test timeout. Production parameters are unchanged.
const keyCache = new Map<string, Promise<string>>()
export function passwordKey(email: string, password = PASSWORD) {
  const cacheKey = `${email}\u0000${password}`
  let key = keyCache.get(cacheKey)
  if (!key) {
    key = derivePasswordKey(email, password)
    keyCache.set(cacheKey, key)
  }
  return key
}

export function tokenFrom(url: string) {
  const token = url.split('/invite/')[1]
  if (!token) throw new Error(`No token in ${url}`)
  return token
}

export async function setPassword(token: string, email: string, password = PASSWORD) {
  const newPassword = await passwordKey(email, password)
  return auth.api.resetPassword({ body: { newPassword, token } })
}

/** Signs in and returns request headers carrying the session cookie. */
export async function signIn(email: string, password = PASSWORD) {
  return signInWithKey(email, await passwordKey(email, password))
}

/** Signs in with an already derived key (e.g. the dev seeder's) and returns the headers. */
export async function signInWithKey(email: string, key: string) {
  const { headers } = await auth.api.signInEmail({
    body: { email, password: key },
    returnHeaders: true,
  })
  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')
  return new Headers({ cookie })
}

/** Creates a user, sets their password through an invite link, and signs them in. */
export async function onboard(email: string, role: 'admin' | 'customer' = 'customer') {
  const user = await createUser(email, role)
  const { url } = await createPasswordLink({ userId: user.id, purpose: 'invite', actor: SYSTEM })
  await setPassword(tokenFrom(url), email)
  return { user, headers: await signIn(email) }
}
