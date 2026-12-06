import { eq } from 'drizzle-orm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { auth, ROLES } from '@/server/auth'
import {
  getSessionUser,
  requireAdmin,
  requireCustomer,
  requireOwnership,
  requireSession,
} from '@/server/auth-guard'
import { getDb } from '@/server/db'
import { createPasswordLink, findPasswordLinkEmail, isAuthorizedSetupRequest } from './auth.service'
import { account } from './auth.table'
import {
  authError,
  createUser,
  onboard,
  PASSWORD,
  SCRYPT_TEST_TIMEOUT_MS,
  SYSTEM,
  setPassword,
  signIn,
  tokenFrom,
} from './auth.test-helpers'
import { derivePasswordKey } from './password-key'

// Runs real scrypt (see SCRYPT_TEST_TIMEOUT_MS).
vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

afterEach(() => vi.restoreAllMocks())

describe('password links', () => {
  it('lets the user set a password once; the link cannot be reused', async () => {
    const user = await createUser('budi@example.com')
    const { url } = await createPasswordLink({ userId: user.id, purpose: 'invite', actor: SYSTEM })

    await setPassword(tokenFrom(url), 'budi@example.com')
    await expect(signIn('budi@example.com')).resolves.toBeInstanceOf(Headers)
    await expect(
      setPassword(tokenFrom(url), 'budi@example.com', 'another-pass-1'),
    ).rejects.toMatchObject(authError('INVALID_TOKEN'))
  })

  it('rejects an expired invite (72 h) and an expired reset link (1 h)', async () => {
    const user = await createUser('siti@example.com')
    const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
    const invite = await createPasswordLink({
      userId: user.id,
      purpose: 'invite',
      actor: SYSTEM,
      now: fourDaysAgo,
    })
    await expect(setPassword(tokenFrom(invite.url), 'siti@example.com')).rejects.toMatchObject(
      authError('INVALID_TOKEN'),
    )

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000)
    const reset = await createPasswordLink({
      userId: user.id,
      purpose: 'reset',
      actor: SYSTEM,
      now: twoHoursAgo,
    })
    await expect(setPassword(tokenFrom(reset.url), 'siti@example.com')).rejects.toMatchObject(
      authError('INVALID_TOKEN'),
    )
  })

  it('revokes the previous link when a new one is created', async () => {
    const user = await createUser('made@example.com')
    const first = await createPasswordLink({ userId: user.id, purpose: 'invite', actor: SYSTEM })
    const second = await createPasswordLink({ userId: user.id, purpose: 'reset', actor: SYSTEM })

    await expect(setPassword(tokenFrom(first.url), 'made@example.com')).rejects.toMatchObject(
      authError('INVALID_TOKEN'),
    )
    await expect(setPassword(tokenFrom(second.url), 'made@example.com')).resolves.toBeDefined()
  })

  it('refuses anything that is not a derived key and stores no credential', async () => {
    const user = await createUser('nur@example.com')
    const { url } = await createPasswordLink({ userId: user.id, purpose: 'invite', actor: SYSTEM })
    const token = tokenFrom(url)

    // A short raw password and a 64-char passphrase (right length, wrong format).
    for (const newPassword of [PASSWORD, 'z'.repeat(64)]) {
      await expect(auth.api.resetPassword({ body: { newPassword, token } })).rejects.toMatchObject(
        authError('INVALID_PASSWORD'),
      )
    }
    const credentials = await getDb().select().from(account).where(eq(account.userId, user.id))
    expect(credentials).toHaveLength(0)
    // The link was not spent by the rejected attempts.
    await expect(setPassword(token, 'nur@example.com')).resolves.toBeDefined()
  })

  it("does not revoke other users' links", async () => {
    const a = await createUser('lina@example.com')
    const b = await createUser('joko@example.com')
    const linkA = await createPasswordLink({ userId: a.id, purpose: 'invite', actor: SYSTEM })
    await createPasswordLink({ userId: b.id, purpose: 'invite', actor: SYSTEM })

    await expect(setPassword(tokenFrom(linkA.url), 'lina@example.com')).resolves.toBeDefined()
  })
})

describe('sign-in', () => {
  it('answers the same for known and unknown emails, whatever the password input', async () => {
    await onboard('terdaftar@example.com')
    const errorFor = async (email: string, password: string) => {
      try {
        await auth.api.signInEmail({ body: { email, password } })
        return 'signed-in'
      } catch (error) {
        const { statusCode, body } = error as { statusCode?: number; body?: unknown }
        return JSON.stringify({ statusCode, body })
      }
    }
    const wrongKey = '0'.repeat(64)
    const answers = [
      await errorFor('terdaftar@example.com', 'x'),
      await errorFor('tidak-ada@example.com', 'x'),
      await errorFor('terdaftar@example.com', 'z'.repeat(64)),
      await errorFor('tidak-ada@example.com', 'z'.repeat(64)),
      await errorFor('terdaftar@example.com', wrongKey),
      await errorFor('tidak-ada@example.com', wrongKey),
    ]
    expect(new Set(answers).size).toBe(1)
    expect(answers[0]).toContain('INVALID_EMAIL_OR_PASSWORD')
  })

  it('fails with a wrong password and never logs the derived key', async () => {
    const { user } = await onboard('yohanes@example.com')
    const logged: unknown[] = []
    for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        logged.push(...args)
      })
    }
    const wrongKey = await derivePasswordKey(user.email, 'salah-salah-123')

    await expect(
      auth.api.signInEmail({ body: { email: user.email, password: wrongKey } }),
    ).rejects.toMatchObject(authError('INVALID_EMAIL_OR_PASSWORD'))
    expect(JSON.stringify(logged)).not.toContain(wrongKey)
  })

  it('blocks a suspended (banned) user', async () => {
    const admin = await onboard('admin@example.com', 'admin')
    const customer = await onboard('dewi@example.com')

    await auth.api.banUser({ body: { userId: customer.user.id }, headers: admin.headers })

    expect(await getSessionUser(customer.headers)).toBeNull()
    await expect(signIn('dewi@example.com')).rejects.toMatchObject({ statusCode: 403 })
  })
})

describe('server-side guards', () => {
  it('rejects requests without a session', async () => {
    await expect(requireSession(new Headers())).rejects.toMatchObject({ status: 401 })
  })

  it('keeps admins and customers in their own areas', async () => {
    const admin = await onboard('admin2@example.com', 'admin')
    const customer = await onboard('rina@example.com')

    await expect(requireAdmin(admin.headers)).resolves.toMatchObject({ role: ROLES.admin })
    await expect(requireCustomer(admin.headers)).rejects.toMatchObject({ status: 403 })
    await expect(requireCustomer(customer.headers)).resolves.toMatchObject({
      role: ROLES.customer,
    })
    await expect(requireAdmin(customer.headers)).rejects.toMatchObject({ status: 403 })
  })

  it('stops customer A from acting on customer B records', async () => {
    const a = await onboard('a@example.com')
    const b = await onboard('b@example.com')
    const userA = await requireCustomer(a.headers)

    expect(() => requireOwnership(userA, a.user.id)).not.toThrow()
    expect(() => requireOwnership(userA, b.user.id)).toThrow(
      expect.objectContaining({ status: 403 }),
    )
  })
})

describe('findPasswordLinkEmail', () => {
  it('returns the account email only for a valid, unexpired link', async () => {
    const user = await createUser('wulan@example.com')
    const { url } = await createPasswordLink({ userId: user.id, purpose: 'invite', actor: SYSTEM })
    const token = tokenFrom(url)

    expect(await findPasswordLinkEmail(token)).toBe('wulan@example.com')
    expect(await findPasswordLinkEmail('not-a-real-token')).toBeNull()
    const fourDaysLater = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
    expect(await findPasswordLinkEmail(token, fourDaysLater)).toBeNull()
  })
})

describe('isAuthorizedSetupRequest', () => {
  const secret = 'test-setup-token-test-setup-token-1234'
  const bearer = (token: string) => new Headers({ authorization: `Bearer ${token}` })

  it('accepts only the exact setup token', () => {
    expect(isAuthorizedSetupRequest(bearer(secret), secret)).toBe(true)
    expect(isAuthorizedSetupRequest(bearer(`${secret}x`), secret)).toBe(false)
    expect(isAuthorizedSetupRequest(new Headers(), secret)).toBe(false)
  })

  it('stays disabled when the secret is missing or too short', () => {
    expect(isAuthorizedSetupRequest(bearer(''), '')).toBe(false)
    expect(isAuthorizedSetupRequest(bearer('short'), 'short')).toBe(false)
    expect(isAuthorizedSetupRequest(bearer(secret), undefined)).toBe(false)
  })
})
