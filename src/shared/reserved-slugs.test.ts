import { describe, expect, it } from 'vitest'
import { RESERVED_SLUGS } from './constants'

// Derived from the files, so a new top-level page or static folder cannot silently become a
// path a wedding slug can take (`/$weddingSlug` sits at the top level too).
const ROUTE_FILES = Object.keys(import.meta.glob('/src/routes/**/*.{ts,tsx}'))
const PUBLIC_FILES = Object.keys(import.meta.glob('/public/**/*'))

function topLevelRouteNames() {
  return ROUTE_FILES.map((file) => file.replace('/src/routes/', '').split(/[/.]/)[0] ?? '')
    .filter((name) => name !== '' && name !== 'index' && name !== '__root')
    .filter((name) => !name.startsWith('$'))
}

function publicFolderNames() {
  return PUBLIC_FILES.map((file) => file.replace('/public/', ''))
    .filter((path) => path.includes('/'))
    .map((path) => path.split('/')[0] ?? '')
}

describe('reserved slugs', () => {
  it('finds the routes and public folders it checks', () => {
    expect(topLevelRouteNames()).toContain('dashboard')
    expect(publicFolderNames()).toContain('demo')
  })

  it('reserves every top-level route and public folder', () => {
    const reserved: readonly string[] = RESERVED_SLUGS
    const missing = [...new Set([...topLevelRouteNames(), ...publicFolderNames()])].filter(
      (name) => !reserved.includes(name),
    )
    expect(missing).toEqual([])
  })
})
