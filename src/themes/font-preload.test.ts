import { describe, expect, it } from 'vitest'
import { themeFontPreloadLinks } from './font-preload'

describe('theme font preload links', () => {
  it('preloads the Sweet Sketch cover font, reusable by the stylesheet (CORS)', () => {
    const links = themeFontPreloadLinks('kertas')
    expect(links).toHaveLength(1)
    // Without crossOrigin the browser downloads the font a second time for @font-face.
    expect(links[0]).toMatchObject({
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      crossOrigin: 'anonymous',
    })
    expect(links[0]?.href).toMatch(/six-hands-chalk.*\.woff2/)
  })

  it('preloads the Sweet Rouge script for the cover names', () => {
    const links = themeFontPreloadLinks('manis')
    expect(links).toHaveLength(1)
    expect(links[0]?.href).toMatch(/marck-script-latin-400.*\.woff2/)
  })

  it('adds nothing for themes without fonts to preload or unknown themes', () => {
    expect(themeFontPreloadLinks('classic')).toEqual([])
    expect(themeFontPreloadLinks('tidak-ada')).toEqual([])
    expect(themeFontPreloadLinks(undefined)).toEqual([])
  })
})
