// Browser-side password hashing (ADR: "Hash passwords in the browser with a server-side pepper").
// The raw password never leaves the device: the client derives a key with scrypt and sends
// that key to Better Auth as the "password". The server then applies a cheap keyed HMAC.
import { scryptAsync } from '@noble/hashes/scrypt.js'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

/** Length of the hex-encoded derived key sent to the server (32 bytes). */
export const PASSWORD_KEY_LENGTH = 64

// Versioned so the parameters can be raised later (see the ADR).
const SALT_PREFIX = 'temukala/password/v1/'
const SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1, dkLen: 32 } as const

const PASSWORD_KEY_PATTERN = /^[0-9a-f]{64}$/

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

/** Derives the key the client sends instead of the password. Slow on purpose (~0.3–0.5 s on a mid-range phone). */
export async function derivePasswordKey(email: string, password: string): Promise<string> {
  const salt = SALT_PREFIX + normalizeEmail(email)
  const key = await scryptAsync(password.normalize('NFKC'), salt, SCRYPT_PARAMS)
  return toHex(key)
}

export function isPasswordKey(value: string) {
  return PASSWORD_KEY_PATTERN.test(value)
}

function toHex(bytes: Uint8Array) {
  let hex = ''
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return hex
}
