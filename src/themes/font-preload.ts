import { findTheme } from './registry'

/**
 * `<link rel="preload">` entries for a theme's fonts (ThemeDefinition.preloadFonts), so the
 * cover's first text does not wait for the stylesheet to discover its font. Empty for themes
 * without any, or an unknown theme.
 */
export function themeFontPreloadLinks(themeId: string | undefined) {
  const fonts = (themeId ? findTheme(themeId)?.preloadFonts : undefined) ?? []
  return fonts.map((href) => ({
    rel: 'preload',
    href,
    as: 'font',
    type: 'font/woff2',
    // Fonts are always fetched in CORS mode; without this the preload is not reused.
    crossOrigin: 'anonymous' as const,
  }))
}
