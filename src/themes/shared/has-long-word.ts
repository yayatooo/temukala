/**
 * True when any word in any name is longer than `maxLetters`. Themes use it to pick a smaller
 * cover title size, so that a long name stays on one line on a narrow phone.
 */
export function hasLongWord(names: string[], maxLetters: number): boolean {
  return names.some((name) => name.split(/\s+/).some((word) => word.length > maxLetters))
}
