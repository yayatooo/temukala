# 13 · M12 — Landing + theme catalog

- **Status:** ✅ Done · merged to `main` (launch item: pilot WhatsApp number)
- **Lane:** — · **Depends on:** M10

## Expected output
- **Landing `/`** (brand identity, Outfit headings, "kamu" voice): hero "Setiap temu, punya cerita." with a live theme mockup in a phone frame · Cara kerja (3 steps) · Fitur (personal links & WhatsApp, RSVP, ucapan, music, gallery) · Tema (cards → catalog) · FAQ · closing CTA · footer. CTAs: Jelajahi tema · Masuk, plus "Tanya via WhatsApp" for pilot interest (hidden until the admin number is set). Signed-in visitors get a link to their dashboard instead of "Masuk".
- **Catalog `/themes`**: one card per registered theme with a live mockup (the real theme with sample content in a phone frame); **demo `/themes/$themeId`**: the full theme with sample content, as guests see it (RSVP and wishes shown as demo notes).
- **Metadata**: title/description/Open Graph for `/` and `/themes` with `og-brand.png` (1200×630, from the logo and brand colours); favicon (SVG + PNG + apple-touch-icon).
- **Cleanup**: the temporary P1 review pages (`/`, `/review/app-shell/*`, `/review/theme/*`) are removed; sample media moves from `/review/theme` to `/demo`.

## Decisions (Yato, 2026-12-08)
1. CTAs per brand (Jelajahi tema · Masuk) plus "Tanya via WhatsApp" to the admin's number. **Launch item:** set `PILOT_WHATSAPP_NUMBER` in `src/features/landing/landing-content.ts`; until then the link stays hidden and the copy never asks visitors to get in touch.
2. Landing: full but short (sections above).
3. Catalog: live mockups + full demo pages (no screenshots to maintain).
4. OG image and favicon made from the logo; a designer's version can replace them later.

## Tasks
- [x] Landing page and header/footer
- [x] Catalog and demo pages (live mockups)
- [x] OG image, favicon, metadata
- [x] Remove the review pages; move sample media
- [x] Milestone: Yato UAT on phone + desktop

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Scope and decisions recorded; branch created | — |
| 2026-12-08 | Review pages removed, sample media moved to /demo, OG image and icons added (this commit alone does not build: `/` still imported the review page until the next commit) | 7324950 |
| 2026-12-08 | Landing, catalog, demos, metadata | 9983899 |
| 2026-12-08 | Code review approved; UI audit fixes: no "hubungi kami" without a contact, one filled CTA per view (outline header button, "Dashboard"), demo pill top-left, no mockups in the landing theme cards and all iframes lazy, clickable cards, brand type scale and tokens, copy, favicon tile, demo Open Graph; `frame-ancestors` header noted for P13 | c4a7489 |
| 2026-12-08 | Re-review: Indonesian "Dasbor" label; compact demo pill; second hero mockup only on wide screens; site URL without trailing slash; re-review approved | f8db363 |
| 2026-12-08 | Yato UAT passed; strict gate green; merged to `main` (no ADR). Open: `PILOT_WHATSAPP_NUMBER` before launch; `frame-ancestors` header in P13 | merge commit |
