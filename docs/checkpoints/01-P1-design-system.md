# 01 · P1 — Design system (brand)

- **Status:** 🟡 In review
- **Lane:** — · **Depends on:** P0
- **Decided:** fonts self-hosted via `@fontsource-variable` (Yato, 2026-12-05)

## Tasks
- [x] Brand tokens in `src/styles/temukala.tokens.css`, light mode only
- [x] Plus Jakarta Sans (`font-sans`) + Outfit (`font-display`), no Google Fonts requests
- [x] Horizontal logo in `public/brand/`
- [x] Shared components: AppShell (sidebar-08), PageHeader, EmptyState, StatCard, ConfirmDialog, FormField, DataTable, BrandLogo
- [x] Guideline rules: touch ≥ 44px, Slate focus ring, no supergraphics on data screens
- [x] AGENTS.md §10 code rules + `noExplicitAny` as error
- [x] Review page at `/` and `/review/app-shell/*` (temporary, removed in M12)
- [x] Yato desktop review: approved; AppShell to be tuned later
- [ ] UI audit pass (`ui-audit` skill)
- [ ] Independent review by Codex (`code-review`), commits `15ef950..a901539`
- [ ] Yato UAT on phone (`/`, AppShell sheet menu, 44px controls, guest table)
- [ ] Remaining brand assets (symbol, white logo, favicon set, apple-touch-icon, og-brand) — not blocking P1, required before P13

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-05 | Brand tokens + fonts | `15ef950` |
| 2026-12-05 | Code rules in AGENTS.md, Biome `noExplicitAny` | `aa20f64` |
| 2026-12-05 | Shared components + review page | `799d2ff` |
| 2026-12-05 | AppShell rebuilt on sidebar-08 after Yato review | `a901539` |
| 2026-12-05 | verify.sh passed on `a901539` (lint, typecheck, test, build) | — |
