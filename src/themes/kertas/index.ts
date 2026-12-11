import type { ThemeDefinition } from '../types'
import demoCouple from './assets/demo-couple.png'
import { KertasTheme } from './kertas-theme'

export const kertasTheme: ThemeDefinition = {
  id: 'kertas',
  name: 'Kertas',
  description:
    'Hangat dan ilustratif: kertas daur ulang, bingkai gambar tangan, dan nama bergaya kaligrafi kuas.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: KertasTheme,
  // The demo shows the concept's couple illustration where customers put their own (cover photo).
  demoMedia: {
    cover: { url: demoCouple, width: 640, height: 526, alt: 'Ilustrasi pasangan pengantin' },
  },
}
