# NNNN: Themes may also self-host a licensed font file from the repo

- **Date:** 2026-12-11
- **Status:** Accepted (Yato, 2026-12-11)
- **Supersedes:** None (extends ADR 0018)
- **Superseded by:** None
- **Related:** ADR 0018 (theme web fonts, @fontsource), BRAND_GUIDELINES §03, `src/themes/README.md` §2.4, theme "kertas" (Sweet Sketch)

## Context

ADR 0018 lets a theme self-host up to two OFL fonts through `@fontsource` packages. The first
product theme's concept uses a chalk brush lettering (Six Hands Chalk) that is not on
`@fontsource`; Yato has the font file (`SixHandsChalk.woff2`) and confirmed it may be used for
commercial web use.

## Decision

- Besides `@fontsource` packages, a theme may self-host a **font file committed to the repo**
  under `src/themes/<id>/assets/fonts/`, declared with its own `@font-face` in the theme's CSS
  (`font-display: swap`, like the packages), so Vite bundles and hashes it.
- **WOFF2 only** (convert TTF/OTF once, outside the repo).
- **Yato confirms the licence allows commercial web embedding** before the file is added; the
  theme CSS header and this ADR record the source and that confirmation.
- ADR 0018's other rules still apply: at most two families per theme, each new font approved.
- First use: theme "kertas" (Sweet Sketch), Six Hands Chalk for the couple's names and section
  titles, with DM Sans (`@fontsource`, OFL) for everything else (Yato, 2026-12-11).

## Alternatives Considered

- **Only @fontsource fonts:** clean licences and versioning, but rules out a concept's own lettering.
- **A font service or CDN:** an extra origin on the guest's first load; against the self-host rule.

## Consequences

- The repo now holds a font binary whose licence lives outside it (Yato's confirmation): keep the
  purchase/licence record with the product owner.
- The file is not subset: Six Hands Chalk is 275 KB (all its glyphs), against ~16 KB for a
  Latin-subset @fontsource font. Subsetting to Latin (e.g. with fonttools `pyftsubset`, a local
  tool, not a project dependency) should come before launch (P13): the names are the cover's
  first text.
