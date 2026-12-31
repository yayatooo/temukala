import type { ThemeDefinition } from '../types'
import { SoganTheme } from './sogan-theme'

export const soganTheme: ThemeDefinition = {
  id: 'sogan',
  name: 'Royal Sogan',
  description: 'Adat Jawa yang modern: cokelat sogan, motif kawung, dan gunungan.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: SoganTheme,
}
