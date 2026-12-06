# 04 · M3 — Content contract + Theme #1

- **Status:** ✅ Done (2026-12-06, merged `7589aad`)
- **Lane:** B (no schema) · **Depends on:** P1

## Tasks
- [x] Zod content contract v1 with `schemaVersion`, all PRD §8 sections, `enabled` per optional section; lenient stored shape vs `publishableContentSchema`; `parseStoredContent` as the single read entry point. **TODO(ADR-0004/0009):** re-check Gift (PRD: deferred/open vs phase plan: max 3) and Music once the ADRs are imported
- [x] `ThemeProps` / `ThemeDefinition` / `getHiddenSections`; theme `classic` (**provisional design**, to be replaced from Figma) rendered from fixture JSON at `/review/theme/classic` (temporary); tokens scoped to `.theme-classic`
- [x] Cross-theme: `Countdown`, `MusicPlayer` (no autoplay, control only after opening), `GiftCard`, `Gallery`; event times in the event's zone (WIB/WITA/WIT), main event = earliest
- [x] Tests: required fields, Gift limit, disabled sections kept, impossible dates, love story entries, account digits, event zones, main event, theme ids, hidden sections (mutation-checked)
- [x] Skills pass: code-review + ui-audit/motion (fresh-context self-checks; all findings fixed), test-rules
- [x] Yato UAT (phone + desktop, WhatsApp): confirmed 2026-12-06
- [x] Pre-merge skills pass on the final commit (re-review + UI re-audit, findings fixed); Codex review not recorded for this branch
- [x] Merged to `main` (`7589aad`, after `chore/untrack-design-files`) and pushed at Yato's request

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Contract, event time, shared theme parts, provisional theme `classic`, fixture preview | `09fc19f` |
| 2026-12-06 | Review fixes: real dates only (impossible dates crashed rendering), love-story entries required, account digits, empty map link allowed, earliest event as main, `parseStoredContent`; theme: `inert` behind cover + focus after opening + h1, unlock fallback and tap-to-skip, `<noscript>` fallback, scrollable cover on short screens, music control after opening, contrast, long strings, no empty gallery heading | `0b5eb24` |
| 2026-12-06 | Test runtime: scrypt in workerd ~0.7 s per derivation. Removed needless scrypt runs (fixed keys in hash tests, dev-seed reuses its keys: 4.3 s → 1.9 s); global `testTimeout` 15 s for CPU contention (stress 8/8 with 4 parallel runs, 10/10 shuffled). Earlier one-off failure seen by the reviewer came from overlapping with mutation runs | — |
| 2026-12-06 | Pre-merge re-audit: focus moved in an effect after the cover is gone (was unreliable on the animated path and the timer fallback), fallback timer cleared on unmount, `inert` only after hydration (no-JS fallback usable), single `transitionend`, music control earlier in tab order, wrapping on all text; scrypt timeout scoped per file (no global timeout), dev-seed cache keyed by email+password, shared `signInWithKey`; stress 8/8 parallel, 10/10 shuffled | `eb88355` |
| 2026-12-06 | Merged and pushed (`7589aad`). Open for later: ADR 0004/0009 alignment (Gift, Music), final theme design from Figma, remove `/review/*` and `public/review/*` in M12 | — |
