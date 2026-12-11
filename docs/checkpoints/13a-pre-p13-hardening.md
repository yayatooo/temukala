# 13a · Pre-P13 hardening (whole-codebase review fixes)

- **Status:** ✅ Done · merged to main (with the WebP asset branch)
- **Depends on:** M12, theme Sweet Sketch (12a)

## Context (Yato, 2026-12-11)
Four independent reviews of the whole codebase before P13 (code-review: security/isolation and
correctness/architecture; ui-audit + motion; test-rules with 21 mutations). No P0, no isolation
gap. Yato approved the split: cheap, high-impact fixes now; launch work stays in P13.

Decisions:
1. Landing hero shows Sweet Sketch and Elegan; Klasik stays in the catalog.
2. The WebP asset branch merges together with this one.

## Tasks
### Security
- [x] Security headers on every response (frame-ancestors/X-Frame-Options, nosniff, Referrer-Policy, HSTS) and `no-store` on private pages; keep TanStack's CSRF middleware
- [x] Better Auth over HTTP: only the endpoints the app uses (sign-in, sign-out, reset-password, get-session); admin permissions narrowed
- [x] `/api/health` without raw error text
- [x] Suspending a customer revokes their unused password links
- [x] Wishes `before` cursor bounded; launch-page words reserved as slugs
### Customer / guest bugs
- [x] Indonesian root error and not-found pages
- [x] Invalid slug in the editor shows the real reason
- [x] "Buka Undangan" shows a loading state until it works
- [x] `og:image` / `og:url` on invitation pages
- [x] Classic/Elegant keep line breaks; zero image sizes guarded
- [x] Phone layout: guest row actions and badges at 360 px, dialogs with the keyboard open, publish bar, preview banner
- [x] Toaster label in Indonesian; publish refused after access ended; media re-checked on publish; wish cap on un-hide
- [x] Landing hero: Sweet Sketch + Elegan
### Tests (surviving mutations)
- [x] Rate limits wired in RSVP/wish server functions; publish after access ended; `changeSlug` slug policy; personal-link wish cap; `countOwnWishes` isolation; admin access change; top-level routes reserved as slugs
### Docs
- [x] AGENTS.md (auth decided: Better Auth, ADR 0011); runbook rate-limit bindings; wish-cap comment

## Moved to P13
Public rate limits / WAF (D1 quota), custom domain, legal pages, full CSP with the R2 origin, font preload, public bundle split, Safari upload transparency, P3 polish (copy "pilot"/"link", forgot-password hint, admin number format, catalog grid, per-theme shapes, duplicated owner lookups).

## Done when
Gate green on HEAD (verify.sh) · reviewed by non-author agents · Yato UAT on phone + desktop · merged to `main`.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-11 | Reviews, scope and split approved (Yato) | — |
| 2026-12-11 | Security: headers + CSRF kept (start.ts), Better Auth HTTP allowlist, narrowed admin permissions, health, links revoked on suspend, cursor bound, reserved slugs | 6562612 |
| 2026-12-11 | Rules: media re-check on publish, wish cap on un-hide; tests for the surviving mutations | 3ba0817 |
| 2026-12-11 | UI: error/not-found pages, slug reason, open button before hydration, og tags, phone layout, toaster label, hero | 047feda |
| 2026-12-11 | Docs: AGENTS.md auth, runbook health/headers/rate-limit bindings | 8e8930c |
| 2026-12-11 | Rate-limit guard test hardened; mutations: 18/18 killed (incl. M12, M15, M17, M18, M20 that survived before) | eb44e0a |
| 2026-12-11 | Review fixes (code: approve; UI: approve with fixes): redirect marker kept, /invite no-store, headers before CSRF; status pages inside layouts, fixed-width open label with aria-disabled, truncated badges, break-words, 44 px row targets, preview safe area, hero fallback | 1540b3b |
| 2026-12-11 | Re-reviews approved (code + UI); strict gate green on 1540b3b (323 tests) | 421c07e |
| 2026-12-11 | Yato UAT passed; merged to main | 3538756 |

## Follow-ups (P13)
- `getSiteUrl()` adds a server-function call to client navigations of invitation pages; fold `siteUrl` into `getPublicInvitation` if it shows up in measurements.
- Cover stays on "Memuat…" if JavaScript loads but throws (old in-app browsers); a CSS-only timeout fallback could open it.
- Dialog close button scrolls away in tall dialogs (footer actions remain).
