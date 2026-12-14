# 12a · Theme "Kertas" (first official product theme)

- **Status:** ✅ Done · merged to main (with the theme guide from `docs/theme-guide`)
- **Depends on:** M11, theme authoring guide (`src/themes/README.md`)

## Context (Yato, 2026-12-11)
A theme for a friend's wedding (Sabil & Sarah), made a general product theme. Concept and assets: `~/Downloads/sabil` (4-page PDF, paper texture, hand-drawn frame).

## Expected output
- Theme `kertas` ("Kertas"): recycled-paper texture, hand-drawn frame (floral corners, rings) around the cover, the couple/events "page" and the closing "page"; chalk-lettered names and section titles (Six Hands Chalk; Mr Dafoe, then Rouge Script, earlier on 2026-12-11) and DM Sans for all other text; dark brown ink; "Buka Undangan" and "Lihat lokasi" as torn-paper ink buttons; gift accounts inside hand-cut vases; two-ring dividers between sections.
- Cover after the concept: "Kepada yth:" + guest name, names in script, the cover photo at the bottom (the couple's illustration: each customer uploads their own) with the open button over it.
- Every content field of the contract (opening, couple + parents + bios + photos, events with maps, countdown, love story, gallery, gift, RSVP, wishes, music, closing, signature).

## Decisions (Yato, 2026-12-11)
1. Two new fonts approved (OFL, self-hosted): Kalam + a brush script. Mr Dafoe chosen over Mrs Saint Delafield (closest to the concept's brush lettering, readable).
2. Concept assets may be used commercially.
3. The illustration comes from the customer's cover photo (theme stays general). The concept's couple illustration (`asset chara.png`) is the theme's demo cover (`demoMedia`); Sabil uploads the same file as his cover photo.
4. Name "Kertas", id `kertas`.

## Tasks
- [x] Theme (CSS tokens, frame, vase, torn buttons, component), registry, styles import
- [x] Assets optimised, WebP (paper ~42 KB; frame with transparent ink ~34 KB, from the opaque original; demo couple illustration 640×526 ~63 KB, trimmed). Was JPEG/PNG 334 KB in total.
- [x] Review (code-review, ui-audit, motion) and Yato UAT on phone + desktop

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-11 | Scope, decisions, fonts (ADR draft) | — |
| 2026-12-11 | Theme implemented | 541311a |
| 2026-12-11 | Code review + UI/motion audit fixes: visible focus ring on ink buttons, cover fits short phones (illustration takes the space left, fixed box, names sized by screen height, padding offsets), cover width-bounded on desktop, vase shoulders in px, closing/parents not all caps, script word spacing, "Kepada Yth.", fixed paper tile, events two columns from md; demo cover shows the concept's couple illustration (`demoMedia`) | 11b1f4e |
| 2026-12-11 | Re-reviews approved (code + UI/motion); demo illustration 640 px (~196 KB); cover also width-capped by screen height (landscape) | cdfa4a8 |
| 2026-12-11 | UAT feedback: countdown without cards (transparent surface/line), straight on the paper | 7fb0a87 |
| 2026-12-11 | Yato UAT passed; merged to main, ADR draft numbered 0018 | e424636 |
| 2026-12-11 | Customer-facing name "Sweet Sketch" (Yato); id stays `kertas` | 421c5ed |
| 2026-12-11 | Theme assets as WebP (334 → 139 KB), converted with the `sharp` already installed by miniflare (no new dependency); guide: theme assets always WebP | 5e28652 |
| 2026-12-11 | Rouge Script replaces Mr Dafoe for names and section titles (titles in title case, not caps) (Yato); review: cover name also capped by width (15vw), title leading 1.15 | fba83db · 6786cb5 · 026ab9a |
| 2026-12-11 | Guest name centred right above the cover illustration (Yato); illustration box capped at its own height (container query) so the name touches the drawing | c56b156 |
| 2026-12-11 | Couple names on the cover larger (Yato): size by the longest word (≤6 letters up to 22vw/13svh, ≤8 16vw, longer 12.5vw) so long single names never break mid-word; smaller stagger offsets | c05a218 |
| 2026-12-11 | Fonts (Yato): Six Hands Chalk (licensed woff2 in assets/fonts, names and section titles) + DM Sans (text) replace Rouge Script and Kalam; name sizes re-measured for the wider chalk lettering; draft ADR on licensed font files | 9cd3105 |
| 2026-12-11 | Cover names laid out like Yato's reference (first name, small "&" dropping between the lines, second name indented); size computed from measured Six Hands Chalk letter widths against the text box (cqw), capped by screen height per line count (review P1/P2); word spacing for the chalk font; tighter guest block and smaller illustration minimum for short phones (review P2) | 2613b1c |
| 2026-12-11 | Cover (Yato): no cover title or date (the names take that space; the date stays on the events and countdown), names larger (10 % into the frame padding, height budget 34svh), guest name right below the couple's | 5475284 |
| 2026-12-11 | Cover names centred in the frame (Yato): the names' box is as wide as its text (w-fit, up to 110 %), second-line indent 0.8em instead of 24 % | a4118f4 |
| 2026-12-11 | Guest name in the upper part of the gap between the names and the illustration on tall screens (Yato); short screens unchanged (the illustration takes the space first) | ea333dd |
| 2026-12-14 | Yato UAT passed; merged to main; licensed-font ADR numbered 0019 | 7b320a0 |

## Follow-ups (not in this branch)
- Uploads in browsers that cannot encode WebP from a canvas (Safari) fall back to JPEG, which turns transparent areas **black**: Sabil should upload the illustration from Chrome (desktop or Android) until `prepare-image.ts` handles transparency (e.g. keep PNG for images with alpha, or fill white). Media module change, needs its own task.
- **Launch blocker (P13):** subset Six Hands Chalk to Latin (275 KB now; the cover names show in a fallback until it arrives, and the swap can shift the cover). Consider a size-adjusted fallback `@font-face` too. Needs a local tool (fonttools `pyftsubset` + brotli): ask Yato before installing.
- Preload the script font for the cover (contract change: theme-level font preloads) if UAT shows a visible font swap.
- Licence record for Six Hands Chalk: foundry, licence name/URL, purchase reference; confirm the repo is private and the licence allows keeping the file in version control (Yato).
