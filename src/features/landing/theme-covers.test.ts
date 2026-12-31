import { describe, expect, it } from 'vitest'
import { themeRegistry } from '@/themes/registry'
import { THEME_COVERS } from './theme-covers'

describe('THEME_COVERS', () => {
  it('has a cover picture for every registered theme', () => {
    const missing = themeRegistry.filter((theme) => !THEME_COVERS[theme.id]).map(({ id }) => id)
    expect(missing).toEqual([])
  })
})
