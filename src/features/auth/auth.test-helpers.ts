// Test helpers for auth tests (not production code; only imported by *.test.ts).
import { auth } from '@/server/auth'
import { createPasswordLink } from './auth.service'
import { derivePasswordKey } from './password-key'

export const PASSWORD = 'rahasia-kita-123'

/** Better Auth error codes asserted in tests, so a rejection for the wrong reason fails. */
export const authError = (code: string) => ({ body: { code } })

export async function createUser(email: string, role: 'admin' | 'customer' = 'customer') {
  const { user } = await auth.api.createUser({ body: { email, name: email, role } })
  return user
}

export function tokenFrom(url: string) {
  const token = url.split('/invite/')[1]
  if (!token) throw new Error(`No token in ${url}`)
  return token
}

export async function setPassword(token: string, email: string, password = PASSWORD) {
  const newPassword = await derivePasswordKey(email, password)
  return auth.api.resetPassword({ body: { newPassword, token } })
}

/** Signs in and returns request headers carrying the session cookie. */
export async function signIn(email: string, password = PASSWORD) {
  const passwordKey = await derivePasswordKey(email, password)
  const { headers } = await auth.api.signInEmail({
    body: { email, password: passwordKey },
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
  const { url } = await createPasswordLink({ userId: user.id, purpose: 'invite' })
  await setPassword(tokenFrom(url), email)
  return { user, headers: await signIn(email) }
}
