import { describe, expect, it, vi } from 'vitest'
import { SCRYPT_TEST_TIMEOUT_MS } from './auth.test-helpers'
import { hashPasswordKey, verifyPasswordKey } from './password-hash'
import { derivePasswordKey, isPasswordKey } from './password-key'

// Runs real scrypt (see SCRYPT_TEST_TIMEOUT_MS).
vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

const PEPPER = 'test-pepper-test-pepper-test-pepper-1234'
const OTHER_PEPPER = 'another-pepper-another-pepper-another-12'

// The server step accepts any 64-hex derived key, so these tests use fixed keys instead of
// running scrypt (slow by design); only the derivation tests below need the real thing.
const KEY = 'a1'.repeat(32)
const WRONG_KEY = 'b2'.repeat(32)

describe('derivePasswordKey', () => {
  it('gives the same key for the same account regardless of email case or spacing', async () => {
    const a = await derivePasswordKey('Aditya@Example.com ', 'rahasia-kita-123')
    const b = await derivePasswordKey('aditya@example.com', 'rahasia-kita-123')
    expect(a).toBe(b)
    expect(isPasswordKey(a)).toBe(true)
  })

  it('salts by email, so the same password gives different keys for different users', async () => {
    const a = await derivePasswordKey('a@example.com', 'rahasia-kita-123')
    const b = await derivePasswordKey('b@example.com', 'rahasia-kita-123')
    expect(a).not.toBe(b)
  })
})

describe('hashPasswordKey / verifyPasswordKey', () => {
  it('verifies the right key and rejects a wrong one', async () => {
    const key = KEY
    const wrong = WRONG_KEY
    const stored = await hashPasswordKey(PEPPER, key)

    expect(await verifyPasswordKey(PEPPER, stored, key)).toBe(true)
    expect(await verifyPasswordKey(PEPPER, stored, wrong)).toBe(false)
  })

  it('is useless without the pepper (database leak alone)', async () => {
    const key = KEY
    const stored = await hashPasswordKey(PEPPER, key)
    expect(await verifyPasswordKey(OTHER_PEPPER, stored, key)).toBe(false)
  })

  it('never stores a raw password', async () => {
    await expect(hashPasswordKey(PEPPER, 'rahasia-kita-123')).rejects.toThrow()
  })

  it('rejects malformed or tampered stored values', async () => {
    const key = KEY
    const stored = await hashPasswordKey(PEPPER, key)
    const tampered = `${stored.slice(0, -1)}${stored.endsWith('0') ? '1' : '0'}`

    expect(await verifyPasswordKey(PEPPER, tampered, key)).toBe(false)
    expect(await verifyPasswordKey(PEPPER, 'scrypt-hash-from-elsewhere', key)).toBe(false)
  })

  it('fails closed when the pepper is missing', async () => {
    const key = KEY
    await expect(hashPasswordKey('', key)).rejects.toThrow()
  })
})
