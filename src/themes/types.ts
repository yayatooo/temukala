import type { ComponentType, ReactNode } from 'react'
import {
  type InvitationContent,
  OPTIONAL_SECTIONS,
  type OptionalSection,
} from '@/features/content/content.schema'

/** A media file ready to render (M6 resolves `mediaId` to this). Sizes avoid layout shift. */
export type ResolvedMedia = {
  url: string
  width: number
  height: number
  alt: string
}

/** Everything a theme receives. Themes only read content; they never fetch or mutate. */
export type ThemeProps = {
  content: InvitationContent
  /** Files referenced by `content`, keyed by `mediaId`. Missing ids are skipped. */
  media: Record<string, ResolvedMedia>
  /** Present on a personal link (`/$weddingSlug/$guestKey`): shown on the cover. */
  guest?: { displayName: string }
  /** Filled by later modules: RSVP form (M9) and wishes (M10). */
  slots?: { rsvp?: ReactNode; wishes?: ReactNode }
}

export type ThemeDefinition = {
  /** Stable identifier stored on an invitation. Never rename once used. */
  id: string
  /** Shown to customers when choosing a theme. */
  name: string
  description: string
  /** Optional sections this theme can show. Others keep their content but are hidden. */
  supportedSections: readonly OptionalSection[]
  Component: ComponentType<ThemeProps>
  /**
   * Sample files for this theme's demo (`/themes/<id>`, catalog mockups), keyed like the
   * sample content's media ids (e.g. `cover`). Overrides the shared sample media; never used
   * on a customer's invitation.
   */
  demoMedia?: Record<string, ResolvedMedia>
  /**
   * Font files (WOFF2 URLs, e.g. imported with `?url`) the theme's pages preload: only a font
   * the cover's first text needs, so it does not wait for the stylesheet to find it.
   */
  preloadFonts?: readonly string[]
}

/**
 * Enabled optional sections that `theme` will not show. The editor preview warns the
 * customer about these (PRD §8); their content is kept.
 */
export function getHiddenSections(
  content: InvitationContent,
  theme: Pick<ThemeDefinition, 'supportedSections'>,
): OptionalSection[] {
  return OPTIONAL_SECTIONS.filter(
    (section) => content[section].enabled && !theme.supportedSections.includes(section),
  )
}
