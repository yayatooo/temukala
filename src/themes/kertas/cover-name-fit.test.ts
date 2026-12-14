import { describe, expect, it } from 'vitest'
import { coverNameFontSize, SECOND_LINE_INDENT_EM, wordWidthEm } from './cover-name-fit'

function parts(size: string) {
  const match = /^min\(6\.5rem, ([\d.]+)svh, ([\d.]+)cqw\)$/.exec(size)
  if (!match) throw new Error(`unexpected size: ${size}`)
  return { svh: Number(match[1]), cqw: Number(match[2]) }
}

// The cover's text box is the 100cqw container; the names' box may be 10 % wider (it reaches
// into the frame's padding) and the second name is indented by SECOND_LINE_INDENT_EM.
function fits(first: string, second: string) {
  const { cqw } = parts(coverNameFontSize(first, second))
  const em = cqw / 100 // font size as a share of the text box width
  const longest = (name: string) => Math.max(...name.split(' ').map(wordWidthEm))
  const lastFirst = first.split(' ').at(-1) ?? ''
  return (
    Math.max(longest(first), wordWidthEm(lastFirst) + 0.6) * em <= 1.1 &&
    (longest(second) + SECOND_LINE_INDENT_EM) * em <= 1.1
  )
}

describe('cover name size (Sweet Sketch)', () => {
  it.each([
    ['Sabil', 'Sarah'],
    ['Anin', 'Adit'],
    ['Muhammad', 'Larasati'],
    ['Alexandria', 'Kurniawati'],
    ['Siti Nur Aini', 'Muhammad Rizky Pratama'],
    ['MMMMMMMM', 'WWWWWWWW'],
  ])('%s & %s: every word fits its line, so none breaks mid-word', (first, second) => {
    expect(fits(first, second)).toBe(true)
  })

  it('gives short names a larger size than long ones', () => {
    const short = parts(coverNameFontSize('Anin', 'Adit')).cqw
    const long = parts(coverNameFontSize('Muhammad', 'Larasati')).cqw
    expect(short).toBeGreaterThan(long * 1.5)
  })

  it('caps by screen height more when full names wrap to several lines', () => {
    const nicknames = parts(coverNameFontSize('Sabil', 'Sarah')).svh
    const fullNames = parts(coverNameFontSize('Siti Nur Aini Rahma', 'Muhammad Rizky Pratama')).svh
    expect(nicknames).toBe(17)
    expect(fullNames).toBeLessThan(nicknames)
  })

  it('keeps the measured size for the concept couple (guards silent drift in the constants)', () => {
    expect(coverNameFontSize('Sabil', 'Sarah')).toBe('min(6.5rem, 17svh, 33.4cqw)')
  })

  it('treats unknown characters (accents, other scripts) as wide', () => {
    expect(wordWidthEm('Zoë')).toBeGreaterThan(wordWidthEm('Zoe'))
  })
})
