# 12b · Theme "Sweet Rouge" (`manis`)

- **Status:** 🟡 In progress · branch `feat/sweet-sketch-rouge-script`
- **Depends on:** theme authoring guide (`src/themes/README.md`), ADR 0018 (theme web fonts)

## Context (Yato, 2026-12-18)
A second hand-drawn theme, "classic but sweet", after a reference Yato shared (a red-on-cream doodle invitation). The style is recreated, not the artwork: every doodle is the theme's own inline SVG.

## Expected output
- Theme `manis` ("Sweet Rouge"): cream paper, one deep red ink, pen-script names and titles with a squiggle underline, doodle hearts, sketched (uneven) boxes, a paper column on a darker backdrop on wide screens.
- Cover: "Anin + Adit = cinta", the cover photo as a tilted sticker among hearts, the date on a red ink blot, "Kepada Yth." + guest, "Buka Undangan".
- "Simpan tanggalnya": the main event's month as a wall calendar with the day in a softly beating heart (off with reduced motion).
- Events on a wavy pen timeline with a heart at each stop and a doodle per event (rings, glasses, gift).
- Every content field of the contract (opening, couple, events, countdown, love story, gallery, gift, RSVP, wishes, music, closing, signature).

## Decisions (Yato, 2026-12-18)
1. Font: **Marck Script** (OFL, `@fontsource/marck-script`, Latin 400, ~13 KB) for names and titles; text in the platform's Plus Jakarta Sans. One new package.
2. Name "Sweet Rouge", id `manis`.

## Tasks
- [x] Theme (CSS tokens, doodles, component), registry, styles import, font preload
- [x] `getCalendarMonth` in `event-time.ts` (+ test); font preload test
- [ ] Visual check at 360×640, short screens, desktop (headless screenshots blocked in the agent sandbox)
- [ ] Review (code-review by another agent, ui-audit, motion) and Yato UAT

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-18 | Scope, decisions (font, name); theme implemented | — |
| 2026-12-18 | Yato feedback: cover date in a crayon cloud (child's drawing), timeline line in the centre with events alternating sides, gift accounts centred in a child's letter frame | — |
| 2026-12-18 | Yato brief "surat coretan anak": cream page (#FBF3E6) in a solid red frame (#8E1F1F) with paper grain; only hearts + wavy underline (one path each, wobble filter), max 2–3 per section on title/photo corners; pasted square photos (white border, tilt), couple photos overlapping; timeline line on the left, time in script; gift on zigzag paper with tape; uneven-radius red buttons; body ≥ 16 px, ~40 % less section spacing; warmer titles; demo photos without grey circles (`demoMedia`). Removed rings, glasses, gift box, crayon cloud, letter frame | — |
| 2026-12-18 | Catalog demo music (all themes): `base-theme.mp3` (Yato) replaces the test tone `tone.wav` | — |
| 2026-12-18/19 | Merged (PR #2). The CI deploy of the merge deleted production's dashboard variables (marketing pages 500): rolled back, then the variables became secrets and `main` was redeployed; theme live (runbook §5 "CI deploys") | 09183a6 |
