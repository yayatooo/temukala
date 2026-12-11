# 0018: Invitation themes may self-host up to two web fonts (@fontsource, per approval)

- **Date:** 2026-12-11
- **Status:** Accepted (Yato, 2026-12-11)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** BRAND_GUIDELINES §03 (max two families per invitation theme), `src/themes/README.md` §2.4, theme "kertas", draft ADR "Themes may also self-host a licensed font file from the repo" (extends this one: licensed non-OFL files)

## Context

The platform self-hosts Plus Jakarta Sans and Outfit (`@fontsource-variable/*`). Invitation themes are the product customers choose; some designs depend on a specific typeface (the first official product theme, "kertas", needs a brush script for the names and a hand-lettered face for the text). System fonts cannot reproduce that look. AGENTS.md requires approval for every new dependency.

## Decision

- A theme may use **at most two font families** (brand rule), **self-hosted** through `@fontsource/<family>` packages: no requests to Google Fonts, no CDN.
- Only the **Latin subset** and the weights the theme uses are imported, **from the theme's own CSS** (e.g. `@import "@fontsource/dm-sans/latin-400.css"`), so the fonts belong to the theme.
- Fonts must be **OFL** (or similarly permissive) for commercial use.
- **Each new font package is approved by Yato** before it is added (still a dependency decision); this ADR records the rule, not a blanket approval.
- First use: theme "kertas" with **Mr Dafoe** (couple names) and **Kalam** (text, 400/700), approved 2026-12-11. Same day, Yato swapped them for **Six Hands Chalk** (names and section titles; a licensed file from the repo, see the draft ADR on licensed font files) and **DM Sans** (text); still two families.

## Alternatives Considered

- **System fonts only:** no dependency, but hand-drawn and script designs lose their character.
- **Google Fonts CDN:** an extra origin on the guest's first load (LCP, privacy) and against the self-host rule in the brand guidelines.
- **Font files committed to the repo:** possible, but `@fontsource` versions the files and their licences cleanly.

## Consequences

- Only the Latin subset is shipped: names with characters outside Latin-1 (e.g. "ğ" in "Çağla", "Ł" in "Łucja") mix in fallback glyphs; acceptable for the pilot.
- Every theme font is part of the CSS bundle's `@font-face` rules; browsers download a face only when text uses it, so other themes and the dashboard do not pay for it.
- Swapping a theme's font later is a dependency change (approval) and a visual change (UAT).
- `bun audit` and licence checks now include theme font packages.
