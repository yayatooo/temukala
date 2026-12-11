# 12a · Theme "Kertas" (first official product theme)

- **Status:** 🔵 In progress · branch `feat/theme-kertas` (on top of `docs/theme-guide`)
- **Depends on:** M11, theme authoring guide (`src/themes/README.md`)

## Context (Yato, 2026-12-11)
A theme for a friend's wedding (Sabil & Sarah), made a general product theme. Concept and assets: `~/Downloads/sabil` (4-page PDF, paper texture, hand-drawn frame).

## Expected output
- Theme `kertas` ("Kertas"): recycled-paper texture, hand-drawn frame (floral corners, rings) around the cover, the couple/events "page" and the closing "page"; brush-script names (Mr Dafoe) and hand-lettered text (Kalam); dark brown ink; "Buka Undangan" and "Lihat lokasi" as torn-paper ink buttons; gift accounts inside hand-cut vases; two-ring dividers between sections.
- Cover after the concept: "Kepada yth:" + guest name, names in script, the cover photo at the bottom (the couple's illustration: each customer uploads their own) with the open button over it.
- Every content field of the contract (opening, couple + parents + bios + photos, events with maps, countdown, love story, gallery, gift, RSVP, wishes, music, closing, signature).

## Decisions (Yato, 2026-12-11)
1. Two new fonts approved (OFL, self-hosted): Kalam + a brush script. Mr Dafoe chosen over Mrs Saint Delafield (closest to the concept's brush lettering, readable).
2. Concept assets may be used commercially.
3. The illustration comes from the customer's cover photo (theme stays general).
4. Name "Kertas", id `kertas`.

## Tasks
- [ ] Theme (CSS tokens, frame, vase, torn buttons, component), registry, styles import
- [ ] Assets optimised (paper 900 px JPEG ~76 KB; frame 900 px transparent PNG ~61 KB, from the opaque original)
- [ ] Review (code-review, ui-audit, motion) and Yato UAT on phone + desktop

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-11 | Scope, decisions, fonts (ADR draft) | — |
