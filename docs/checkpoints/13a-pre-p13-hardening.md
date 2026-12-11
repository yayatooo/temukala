# 13a · Pre-P13 hardening (whole-codebase review fixes)

- **Status:** 🔵 In progress · branch `fix/pre-p13-hardening` (on top of `chore/theme-assets-webp`)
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
- [ ] Security headers on every response (frame-ancestors/X-Frame-Options, nosniff, Referrer-Policy, HSTS) and `no-store` on private pages; keep TanStack's CSRF middleware
- [ ] Better Auth over HTTP: only the endpoints the app uses (sign-in, sign-out, reset-password, get-session); admin permissions narrowed
- [ ] `/api/health` without raw error text
- [ ] Suspending a customer revokes their unused password links
- [ ] Wishes `before` cursor bounded; launch-page words reserved as slugs
### Customer / guest bugs
- [ ] Indonesian root error and not-found pages
- [ ] Invalid slug in the editor shows the real reason
- [ ] "Buka Undangan" shows a loading state until it works
- [ ] `og:image` / `og:url` on invitation pages
- [ ] Classic/Elegant keep line breaks; zero image sizes guarded
- [ ] Phone layout: guest row actions and badges at 360 px, dialogs with the keyboard open, publish bar, preview banner
- [ ] Toaster label in Indonesian; publish refused after access ended; media re-checked on publish; wish cap on un-hide
- [ ] Landing hero: Sweet Sketch + Elegan
### Tests (surviving mutations)
- [ ] Rate limits wired in RSVP/wish server functions; publish after access ended; `changeSlug` slug policy; personal-link wish cap; `countOwnWishes` isolation; admin access change; top-level routes reserved as slugs
### Docs
- [ ] AGENTS.md (auth decided: Better Auth, ADR 0011); runbook rate-limit bindings; wish-cap comment

## Moved to P13
Public rate limits / WAF (D1 quota), custom domain, legal pages, full CSP with the R2 origin, font preload, public bundle split, Safari upload transparency, P3 polish (copy "pilot"/"link", forgot-password hint, admin number format, catalog grid, per-theme shapes, duplicated owner lookups).

## Done when
Gate green on HEAD (verify.sh) · reviewed by non-author agents · Yato UAT on phone + desktop · merged to `main`.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-11 | Reviews, scope and split approved (Yato) | — |
