import { classicTheme } from './classic'
import type { ThemeDefinition } from './types'

// APPEND-ONLY: add one entry per theme. Never remove or rename an id that invitations may use.
export const themeRegistry: readonly ThemeDefinition[] = [classicTheme]

export function findTheme(id: string) {
  return themeRegistry.find((theme) => theme.id === id)
}
