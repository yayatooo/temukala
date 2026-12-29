import type { ThemeDefinition } from '../types'
import { SageTheme } from './sage-theme'

export const sageTheme: ThemeDefinition = {
  id: 'sage',
  name: 'Sage Garden',
  description: 'Taman yang teduh: hijau sage, bingkai lengkung, dan ranting daun.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: SageTheme,
}
