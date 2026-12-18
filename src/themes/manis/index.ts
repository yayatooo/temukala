import marckScript from '@fontsource/marck-script/files/marck-script-latin-400-normal.woff2?url'
import type { ResolvedMedia, ThemeDefinition } from '../types'
import demoPhotoBlush from './assets/demo-photo-blush.svg'
import demoPhotoWarm from './assets/demo-photo-warm.svg'
import { ManisTheme } from './manis-theme'

// Plain paper with one heart, in place of the shared grey-circle samples: the demo shows where
// photos go without a placeholder that looks like an icon.
const warm: ResolvedMedia = { url: demoPhotoWarm, width: 1000, height: 1000, alt: '' }
const blush: ResolvedMedia = { url: demoPhotoBlush, width: 1000, height: 1000, alt: '' }

export const manisTheme: ThemeDefinition = {
  id: 'manis',
  // Customer-facing name (Yato, 2026-12-18): an English product name; the id stays `manis`.
  name: 'Sweet Rouge',
  description:
    'Seperti surat kertas yang dicoret anak kecil: bingkai merah, foto tertempel, dan coretan hati.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: ManisTheme,
  demoMedia: {
    cover: blush,
    'partner-1': warm,
    'partner-2': blush,
    'gallery-1': warm,
    'gallery-2': blush,
    'gallery-3': blush,
    'gallery-4': warm,
  },
  // The couple's names on the cover are the first text guests see.
  preloadFonts: [marckScript],
}
