# 01 · P1 — Design system (brand)

- **Status:** ✅ Done (2026-12-06)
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
- [x] Language rule: user-facing text Indonesian only, code English only (AGENTS.md §8)
- [x] UI audit + motion pass (`ui-audit`, `motion` skills; fresh-context subagent) — findings fixed
- [x] Pre-review self-check (`code-review` skill via fresh-context subagent) — required finding fixed
- [x] Independent review by Codex (`code-review`), commits `15ef950..HEAD` — confirmed done by Yato
- [x] Yato UAT on phone (`/`, AppShell sheet menu, "Aksi tamu" menu, guest table) — confirmed done by Yato
- [ ] ~~Remaining brand assets~~ → deferred to P13 (symbol, white logo, favicon set, apple-touch-icon, og-brand); not blocking P1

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
| 2026-12-06 | Skills pass on P1 (all 8); fixed Batch 1 + 2: FormField useId, AppShell min-w-0 + breadcrumb truncate, invalid focus ring, reduced motion, 44px menu items, non-destructive archive, Indonesian labels, Slate focus outline, ConfirmDialog focus + controlled mode, Cmd+B in inputs, overlay token, table scroll region, toast 250ms, enter/exit easing, fixed skeleton width; removed label under logo | `dec81a7` |
| 2026-12-06 | Codex review and phone UAT confirmed done by Yato (reports not attached in repo). Brand assets deferred to P13. P1 closed | — |
| 2026-12-06 | Design handoff summary for Figma (figcraft via Codex): `docs/design/01-P1-design-system.md` | see commit |
