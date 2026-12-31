# 12c · Themes "Royal Sogan", "Sage Garden", "Daily Vows" (`sogan`, `sage`, `gazette`)

- **Status:** ✅ Done · merged to main and live (PR #8)
- **Depends on:** theme authoring guide (`src/themes/README.md`)

## Context (Yato, 2026-12-29)
Three more themes for the catalog, tried locally by Yato before release. Improvements and more assets will follow later.

## Expected output
- `sogan` ("Royal Sogan"): modern Javanese, sogan browns on ivory, kawung and gunungan.
- `sage` ("Sage Garden"): sage and leaf green, arch frames, leaf sprigs.
- `gazette` ("Daily Vows"): black and white newspaper style.
- All optional sections of the content contract; shared cover, countdown, gallery, gift and music parts. System serif and the platform sans: no new font or package.
- `hasLongWord` in `src/themes/shared/` (tested): the three covers use a smaller title size for long names.

## Decisions (Yato, 2026-12-29)
1. Royal Sogan keeps the Javanese words "Pawiwahan" and "Matur nuwun", as an exception to the Indonesian-only rule (AGENTS.md §8).

## Tasks
- [x] Themes (CSS tokens, components), registry, styles import
- [x] Independent review (Otto): passed after two rounds of fixes
- [x] Yato tried the local version and accepted it for now ("untuk sekarang oke"); device, browser and how far they scrolled: not recorded
- [x] Release and checks in production

Not tested before release: real phones, Safari, WhatsApp in-app browser, real couple photos, a real personal guest link, the real RSVP form and wishes, editor preview, admin screens, the copy-account button (checked on the demo after release, see Log), loading speed, the OS reduced-motion setting, a browser with JavaScript off.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-29 | Three themes implemented; review fixes: long names no longer clipped on the Daily Vows cover, title line spacing restored; accepted by Yato for release | — |
| 2026-12-29 | Merged (PR #8) and live. Checked in production: health, public pages, security headers, catalog; the three demos at desktop width (cover opens, all sections, countdown, photos, music) and at 360×640 with emulated reduced motion (cover opens at once, copy-account button, no sideways scroll) | f6aa03d |
