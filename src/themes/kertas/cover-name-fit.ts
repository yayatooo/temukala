// Fits the couple's names on the Sweet Sketch cover: as large as the frame allows without
// breaking a word. Widths are Six Hands Chalk advances in em, measured from the font file
// (2026-12-11); unknown characters count as wide.

const LETTER_EM: Record<string, number> = {
  a: 0.362,
  b: 0.359,
  c: 0.326,
  d: 0.435,
  e: 0.35,
  f: 0.38,
  g: 0.398,
  h: 0.41,
  i: 0.296,
  j: 0.269,
  k: 0.446,
  l: 0.391,
  m: 0.542,
  n: 0.362,
  o: 0.331,
  p: 0.409,
  q: 0.28,
  r: 0.313,
  s: 0.319,
  t: 0.337,
  u: 0.349,
  v: 0.313,
  w: 0.453,
  x: 0.379,
  y: 0.312,
  z: 0.576,
  A: 0.658,
  B: 0.719,
  C: 0.632,
  D: 0.81,
  E: 0.569,
  F: 0.609,
  G: 0.712,
  H: 0.745,
  I: 0.472,
  J: 0.67,
  K: 0.866,
  L: 0.766,
  M: 0.925,
  N: 0.727,
  O: 0.812,
  P: 0.775,
  Q: 0.508,
  R: 0.609,
  S: 0.539,
  T: 0.622,
  U: 0.655,
  V: 0.516,
  W: 0.67,
  X: 0.604,
  Y: 0.552,
  Z: 0.701,
  "'": 0.338,
  '-': 0.464,
  '.': 0.262,
}
const UNKNOWN_EM = 0.75
/** Brush swashes reach past the advance (measured up to ~0.4em on a word). */
const SWASH_EM = 0.4
/** The small "&" after the first name (0.65em glyph + margin). */
const AMPERSAND_EM = 0.7
/** The second name's indent, in em (the names' box is as wide as its text, centred). */
export const SECOND_LINE_INDENT_EM = 0.8
/** A space plus the extra word spacing set on `.kertas-script`. */
const SPACE_EM = 0.45
/** The names' box may be up to 10 % wider than the text box (it reaches into the frame's padding). */
const NAME_BOX_SHARE = 1.1
/** Screen-height budget for all name lines, in svh (no title, date or illustration on this cover). */
const HEIGHT_BUDGET_SVH = 42
/** Line box height per line in em (line-height 1 plus the tight overlap). */
const LINE_EM = 1

export function wordWidthEm(word: string) {
  let width = SWASH_EM
  for (const char of word) width += LETTER_EM[char] ?? UNKNOWN_EM
  return width
}

function words(name: string) {
  return name.split(/\s+/).filter((word) => word !== '')
}

/** Lines a name takes when every line is at most `lineEm` wide (wrapping at spaces). */
function lineCount(name: string, lineEm: number) {
  let lines = 1
  let used = 0
  for (const word of words(name)) {
    const width = wordWidthEm(word)
    if (used > 0 && used + SPACE_EM + width > lineEm) {
      lines += 1
      used = width
    } else {
      used += (used > 0 ? SPACE_EM : 0) + width
    }
  }
  return lines
}

/**
 * CSS font-size for the two names, in container units of the cover's text box (`cqw`), capped
 * by the screen height so the open button stays in view.
 */
export function coverNameFontSize(firstName: string, secondName: string) {
  const firstWords = words(firstName)
  const lastWord = firstWords.at(-1) ?? ''
  // Every word must fit on its line; the "&" rides on the first name's last line.
  const firstNeed = Math.max(
    ...firstWords.map(wordWidthEm),
    wordWidthEm(lastWord) + AMPERSAND_EM,
    1,
  )
  const secondNeed = Math.max(...words(secondName).map(wordWidthEm), 1) + SECOND_LINE_INDENT_EM
  const widthShare = NAME_BOX_SHARE / Math.max(firstNeed, secondNeed)
  // Line count at that size: the names' box holds NAME_BOX_SHARE / widthShare em per line.
  const lineEm = NAME_BOX_SHARE / widthShare
  const lines = lineCount(firstName, lineEm) + lineCount(secondName, lineEm - SECOND_LINE_INDENT_EM)
  const cqw = Math.floor(widthShare * 100 * 0.97 * 10) / 10
  const svh = Math.floor((HEIGHT_BUDGET_SVH / Math.max(lines, 2) / LINE_EM) * 10) / 10
  return `min(8rem, ${svh}svh, ${cqw}cqw)`
}
