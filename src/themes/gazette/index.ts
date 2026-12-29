import type { ThemeDefinition } from '../types'
import { GazetteTheme } from './gazette-theme'

export const gazetteTheme: ThemeDefinition = {
  id: 'gazette',
  name: 'Daily Vows',
  description: 'Kabar bahagia bergaya koran: hitam putih, tegas, dan jenaka.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: GazetteTheme,
}
