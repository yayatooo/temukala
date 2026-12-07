import { describe, expect, it } from 'vitest'
import { buildGuestKey, parseGuestKey } from './guests.schema'

const KEY = 'k7fq2xp9m3'

describe('guest link key', () => {
  it('puts a readable name before the key', () => {
    expect(buildGuestKey('Budi Santoso', KEY)).toBe(`budi-santoso-${KEY}`)
    expect(buildGuestKey('Keluarga Bpk. Hartono & Ibu', KEY)).toBe(
      `keluarga-bpk-hartono-ibu-${KEY}`,
    )
  })

  it('uses only the key when the name has no letters or digits', () => {
    expect(buildGuestKey('🙂', KEY)).toBe(KEY)
  })

  it('cuts long names so the link stays short', () => {
    const key = buildGuestKey(`${'a'.repeat(30)} ${'b'.repeat(30)}`, KEY)
    expect(key.length).toBeLessThanOrEqual(40 + 1 + KEY.length)
    expect(key.endsWith(`-${KEY}`)).toBe(true)
    expect(key).not.toContain('--')
  })

  it('never ends the name part with a hyphen where the name is cut', () => {
    // The 40th character of the readable part is the space between the two words.
    expect(buildGuestKey(`${'a'.repeat(39)} bbb`, KEY)).toBe(`${'a'.repeat(39)}-${KEY}`)
  })

  it('reads the key back from any link built from it', () => {
    for (const name of ['Budi Santoso', '🙂', 'a'.repeat(90)]) {
      expect(parseGuestKey(buildGuestKey(name, KEY))).toBe(KEY)
    }
    expect(parseGuestKey(`Budi-${KEY.toUpperCase()}`)).toBe(KEY)
  })

  it('rejects keys of the wrong length or with letters outside the alphabet', () => {
    for (const bad of [
      '',
      'budi',
      'budi-k7fq2xp9m',
      'budi-k7fq2xp9m3a',
      'budi-k7fq2xp9mi',
      'k7fq2xp9mo',
    ]) {
      expect(parseGuestKey(bad)).toBeNull()
    }
  })
})
