import { describe, expect, it } from 'vitest'
import { hashPasswordKey, verifyPasswordKey } from './password-hash'
import { derivePasswordKey, isPasswordKey } from './password-key'

const PEPPER = 'test-pepper-test-pepper-test-pepper-1234'
const OTHER_PEPPER = 'another-pepper-another-pepper-another-12'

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
    const key = await derivePasswordKey('a@example.com', 'rahasia-kita-123')
    const wrong = await derivePasswordKey('a@example.com', 'rahasia-kita-124')
    const stored = await hashPasswordKey(PEPPER, key)

    expect(await verifyPasswordKey(PEPPER, stored, key)).toBe(true)
    expect(await verifyPasswordKey(PEPPER, stored, wrong)).toBe(false)
  })

  it('is useless without the pepper (database leak alone)', async () => {
    const key = await derivePasswordKey('a@example.com', 'rahasia-kita-123')
    const stored = await hashPasswordKey(PEPPER, key)
    expect(await verifyPasswordKey(OTHER_PEPPER, stored, key)).toBe(false)
  })

  it('never stores a raw password', async () => {
    await expect(hashPasswordKey(PEPPER, 'rahasia-kita-123')).rejects.toThrow()
  })

  it('rejects malformed or tampered stored values', async () => {
    const key = await derivePasswordKey('a@example.com', 'rahasia-kita-123')
    const stored = await hashPasswordKey(PEPPER, key)
    const tampered = `${stored.slice(0, -1)}${stored.endsWith('0') ? '1' : '0'}`

    expect(await verifyPasswordKey(PEPPER, tampered, key)).toBe(false)
    expect(await verifyPasswordKey(PEPPER, 'scrypt-hash-from-elsewhere', key)).toBe(false)
  })

  it('fails closed when the pepper is missing', async () => {
    const key = await derivePasswordKey('a@example.com', 'rahasia-kita-123')
    await expect(hashPasswordKey('', key)).rejects.toThrow()
  })
})
