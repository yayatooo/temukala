// Server side of browser-side password hashing (see ADR). Server-only: needs PASSWORD_PEPPER.
// Stores `tk1$<saltHex>$<tagHex>` where tag = HMAC-SHA256(pepper, salt || derivedKey).
import { timingSafeEqual } from 'node:crypto'
import { isPasswordKey } from './password-key'

const FORMAT_PREFIX = 'tk1'
const SALT_BYTES = 16
const MIN_PEPPER_LENGTH = 32

export async function hashPasswordKey(pepper: string, passwordKey: string): Promise<string> {
  if (!isPasswordKey(passwordKey)) {
    // Never store anything that is not a derived key (e.g. a raw password sent by mistake).
    throw new Error('Password must be a derived key')
  }
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const tag = await computeTag(pepper, salt, passwordKey)
  return `${FORMAT_PREFIX}$${toHex(salt)}$${toHex(tag)}`
}

export async function verifyPasswordKey(
  pepper: string,
  stored: string,
  passwordKey: string,
): Promise<boolean> {
  if (!isPasswordKey(passwordKey)) return false
  const [prefix, saltHex, tagHex] = stored.split('$')
  if (prefix !== FORMAT_PREFIX || !saltHex || !tagHex) return false

  const salt = fromHex(saltHex)
  const expected = fromHex(tagHex)
  if (!salt || !expected) return false

  const actual = await computeTag(pepper, salt, passwordKey)
  if (actual.byteLength !== expected.byteLength) return false
  return timingSafeEqual(actual, expected)
}

async function computeTag(pepper: string, salt: Uint8Array, passwordKey: string) {
  if (pepper.length < MIN_PEPPER_LENGTH) {
    // Fail closed: a missing or weak pepper must never produce usable hashes.
    throw new Error('PASSWORD_PEPPER is missing or too short')
  }
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const message = new Uint8Array([...salt, ...encoder.encode(passwordKey)])
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, message))
}

function toHex(bytes: Uint8Array) {
  let hex = ''
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return hex
}

function fromHex(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/.test(hex)) return null
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}
