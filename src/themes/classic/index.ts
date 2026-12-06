import type { ThemeDefinition } from '../types'
import { ClassicTheme } from './classic-theme'

export const classicTheme: ThemeDefinition = {
  id: 'classic',
  name: 'Klasik',
  description: 'Hangat dan sederhana, dengan sampul pembuka dan galeri foto.',
  supportedSections: ['countdown', 'loveStory', 'gallery', 'gift', 'rsvp', 'music', 'closing'],
  Component: ClassicTheme,
}
