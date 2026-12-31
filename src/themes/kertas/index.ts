import type { ThemeDefinition } from '../types'
import sixHandsChalk from './assets/fonts/six-hands-chalk.woff2?url'
import { KertasTheme } from './kertas-theme'

export const kertasTheme: ThemeDefinition = {
  id: 'kertas',
  // Customer-facing name (Yato, 2026-12-11): an English product name; the id stays `kertas`.
  name: 'Sweet Sketch',
  description:
    'Hangat dan ilustratif: kertas daur ulang, bingkai gambar tangan, dan nama bergaya kaligrafi kuas.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: KertasTheme,
  // The couple's names on the cover are the first text guests see.
  preloadFonts: [sixHandsChalk],
}
