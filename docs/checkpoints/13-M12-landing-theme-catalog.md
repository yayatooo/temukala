# 13 · M12 — Landing + theme catalog

- **Status:** 🔵 In progress · branch `feat/m12-landing`
- **Lane:** — · **Depends on:** M10

## Expected output
- **Landing `/`** (brand identity, Outfit headings, "kamu" voice): hero "Setiap temu, punya cerita." with a live theme mockup in a phone frame · Cara kerja (3 steps) · Fitur (personal links & WhatsApp, RSVP, ucapan, music, gallery) · Tema (cards → catalog) · FAQ · closing CTA · footer. CTAs: Jelajahi tema · Masuk, plus "Tanya via WhatsApp" for pilot interest (hidden until the admin number is set). Signed-in visitors get a link to their dashboard instead of "Masuk".
- **Catalog `/themes`**: one card per registered theme with a live mockup (the real theme with sample content in a phone frame); **demo `/themes/$themeId`**: the full theme with sample content, as guests see it (RSVP and wishes shown as demo notes).
- **Metadata**: title/description/Open Graph for `/` and `/themes` with `og-brand.png` (1200×630, from the logo and brand colours); favicon (SVG + PNG + apple-touch-icon).
- **Cleanup**: the temporary P1 review pages (`/`, `/review/app-shell/*`, `/review/theme/*`) are removed; sample media moves from `/review/theme` to `/demo`.

## Decisions (Yato, 2026-12-08)
1. CTAs per brand (Jelajahi tema · Masuk) plus "Tanya via WhatsApp" to the admin's number (pending: the number).
2. Landing: full but short (sections above).
3. Catalog: live mockups + full demo pages (no screenshots to maintain).
4. OG image and favicon made from the logo; a designer's version can replace them later.

## Tasks
- [ ] Landing page and header/footer
- [ ] Catalog and demo pages (live mockups)
- [ ] OG image, favicon, metadata
- [ ] Remove the review pages; move sample media
- [ ] Milestone: Yato UAT on phone + desktop

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Scope and decisions recorded; branch created | — |
