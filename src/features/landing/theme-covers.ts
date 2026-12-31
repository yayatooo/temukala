import classic from './assets/cover-classic.webp'
import elegant from './assets/cover-elegant.webp'
import gazette from './assets/cover-gazette.webp'
import kertas from './assets/cover-kertas.webp'
import manis from './assets/cover-manis.webp'
import sage from './assets/cover-sage.webp'
import sogan from './assets/cover-sogan.webp'

/** The size of every cover picture: a 390 × 720 phone screen at 1.5x. */
export const THEME_COVER_WIDTH = 585
export const THEME_COVER_HEIGHT = 1080

/**
 * A picture of each theme's real cover with the sample content, by theme id. Retake a theme's
 * picture when its cover changes, and add one for every new theme (see `theme-covers.test.ts`).
 */
export const THEME_COVERS: Partial<Record<string, string>> = {
  classic,
  elegant,
  kertas,
  manis,
  sogan,
  sage,
  gazette,
}
