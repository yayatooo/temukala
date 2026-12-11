import type { ThemeDefinition } from '../types'
import { KertasTheme } from './kertas-theme'

export const kertasTheme: ThemeDefinition = {
  id: 'kertas',
  name: 'Kertas',
  description:
    'Hangat dan ilustratif: kertas daur ulang, bingkai gambar tangan, dan nama bergaya kaligrafi kuas.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: KertasTheme,
}
