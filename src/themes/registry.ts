import { classicTheme } from './classic'
import { elegantTheme } from './elegant'
import { gazetteTheme } from './gazette'
import { kertasTheme } from './kertas'
import { manisTheme } from './manis'
import { sageTheme } from './sage'
import { soganTheme } from './sogan'
import type { ThemeDefinition } from './types'

// APPEND-ONLY: add one entry per theme. Never remove or rename an id that invitations may use.
export const themeRegistry: readonly ThemeDefinition[] = [
  classicTheme,
  elegantTheme,
  kertasTheme,
  manisTheme,
  soganTheme,
  sageTheme,
  gazetteTheme,
]

export function findTheme(id: string) {
  return themeRegistry.find((theme) => theme.id === id)
}
