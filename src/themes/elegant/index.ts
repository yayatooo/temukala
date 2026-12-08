import type { ThemeDefinition } from '../types'
import { ElegantTheme } from './elegant-theme'

export const elegantTheme: ThemeDefinition = {
  id: 'elegant',
  name: 'Elegan',
  description:
    'Formal dan anggun: hijau tua dengan sentuhan emas, cocok juga untuk undangan keluarga.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: ElegantTheme,
}
