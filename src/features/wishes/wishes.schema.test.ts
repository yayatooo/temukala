import { describe, expect, it } from 'vitest'
import { submitWishSchema, WISH_LIMITS, wishMessageSchema, wishNameSchema } from './wishes.schema'

describe('wish input', () => {
  it('cleans the message: no control characters, at most one empty line in a row', () => {
    expect(wishMessageSchema.parse('  Selamat\u0007!\r\n\r\n\r\n\r\nBahagia selalu  ')).toBe(
      'Selamat!\n\nBahagia selalu',
    )
  })

  it('keeps the name on one line', () => {
    expect(wishNameSchema.parse(' Rina\n  Sari\t')).toBe('Rina Sari')
  })

  it('enforces the length limits after cleaning', () => {
    expect(wishMessageSchema.safeParse('x'.repeat(WISH_LIMITS.messageMax)).success).toBe(true)
    expect(wishMessageSchema.safeParse('x'.repeat(WISH_LIMITS.messageMax + 1)).success).toBe(false)
    expect(wishNameSchema.safeParse('x'.repeat(WISH_LIMITS.nameMax + 1)).success).toBe(false)
  })

  it('the general link needs a name; a personal link does not', () => {
    const base = { slug: 'anin-adit', message: 'Selamat!' }
    expect(submitWishSchema.safeParse(base).success).toBe(false)
    expect(submitWishSchema.safeParse({ ...base, name: 'Rina' }).success).toBe(true)
    expect(submitWishSchema.safeParse({ ...base, guestKey: 'budi-k7fq2xp9m3' }).success).toBe(true)
  })
})
