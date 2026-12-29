import { describe, expect, it } from 'vitest'
import { hasLongWord } from './has-long-word'

describe('hasLongWord', () => {
  it('is false up to the limit and true above it', () => {
    expect(hasLongWord(['Kusumawar'], 9)).toBe(false)
    expect(hasLongWord(['Kusumaward'], 9)).toBe(true)
  })

  it('measures single words, not the whole name', () => {
    expect(hasLongWord(['Anindya Larasati Putri'], 9)).toBe(false)
  })

  it('checks every name', () => {
    expect(hasLongWord(['Anin', 'Wahyuningtyas'], 11)).toBe(true)
  })
})
