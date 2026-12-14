# 14 · P13 — Hardening & launch

- **Status:** 🔵 In progress · P13a (code) ✅ merged to main 2026-12-14; P13b (operations) run by Yato with the runbook
- **Lane:** — · **Depends on:** All modules, 13a (pre-P13 review fixes)

## Decisions (Yato, 2026-12-14)
1. **D11 retention:** keep invitation data during the pilot; on a customer's request the admin deletes it ("Hapus data undangan": guests, RSVPs, wishes, media files, content; audited). Automatic deletion is decided after the pilot.
2. **D12 caching:** public invitation pages stay `no-store` (AC-10: ending/suspension applies at once). Quotas are protected by per-IP rate limits on public reads; immutable media files are cached at the edge.
3. **Error monitoring:** built-in Workers Logs (observability on); no new service. Logs carry no personal data.
4. **Legal pages:** not for the pilot (limited to people Yato invites); before opening to the public.
5. **Six Hands Chalk:** subset to Latin with fonttools (local tool, not a project dependency; Yato approved installing it).
6. **Safari transparency:** keep PNG when the browser cannot encode WebP and the image has transparent pixels.
7. Brand assets: favicon set, apple-touch-icon and og-brand exist; the symbol and white logo are not used anywhere, so not needed for the pilot.

## Tasks
### P13a — code (this branch)
- [x] Six Hands Chalk subset to Latin (275 → 139 KB) + preloaded on the theme's pages (a size-adjusted fallback does not help on Android, which has no local serif to adjust)
- [x] Per-IP rate limit on public reads (open invitation, wish list, media); edge cache for media files (draft ADR)
- [x] Content-Security-Policy in report-only mode (enforce after UAT shows no violations in the console)
- [x] D11: admin "Hapus data undangan" (audited, typed confirmation, tests incl. isolation)
- [x] Safari: PNG for transparent images when WebP cannot be encoded (client + server checks)
- [x] Error logging without personal data (audited: ids only); runbook: reading Workers Logs, what they contain
- [x] Copy polish: "tautan" instead of "link" everywhere, no "pilot" in customer UI (landing keeps the programme name), forgot-password hint, catalog grid 3 columns from lg. Admin number format skipped: pilot counts stay far below 1.000
- [x] `bun audit` (2026-12-14): only the accepted esbuild advisory (0.18.20 via drizzle-kit, dev CLI) · [x] final security pass (independent code review, UI audit, test audit with mutations: all approve)
### P13b — operations (Yato, runbook)
- [ ] Cloudflare: D1, R2 (+ CORS, API token), secrets, deploy, custom domain `temukala.craftbygrace.com`, first admin
- [ ] D1 backup/restore verified (Time Travel restore to a test database)
- [ ] Measure sign-in CPU time (Workers Logs `cpuTime`) under the Free plan's 10 ms (ADR 0012)
- [ ] LCP on a mid-range Android, WCAG 2.2 AA on core flows, WhatsApp link preview on real phones
- [ ] `PILOT_WHATSAPP_NUMBER` (landing contact) from Yato
- [ ] Six Hands Chalk licence record (foundry, licence, purchase); repo private
- [ ] Manual UAT AC-01..AC-12, pilot launch

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main` · P13b done.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | esbuild advisory via drizzle-kit accepted for now (Yato); re-check on drizzle-kit update | — |
| 2026-12-14 | Decisions D11, D12 (ADR 0020), monitoring, legal, font subset, Safari PNG (Yato) | — |
| 2026-12-14 | Font: Six Hands Chalk subset (Latin-1, 139 KB), `preloadFonts` on Sweet Sketch pages (invitation, demo, preview); licence origin recorded (ParaType) | 48bddd3 |
| 2026-12-14 | Public reads: PUBLIC_PAGE_LIMITER / MEDIA_LIMITER per IP, "Sedang ramai" status, media cached per data centre (1 day); rateLimitIpKey and RateLimiter moved to src/server/rate-limit.ts; draft ADR (D12) | 657c249 |
| 2026-12-14 | Full CSP as Content-Security-Policy-Report-Only (framing stays enforced) | f6eba61 |
| 2026-12-14 | D11: deleteInvitationData (admin, typed address, one batch, R2 files, audit with counts); ConfirmDialog gains children + confirmDisabled; runbook §3c-3 | 32b2e1a |
| 2026-12-14 | Safari: transparent images kept as PNG (shrunk to fit 2 MB) when WebP cannot be encoded; server allows image/png with its signature; SVG/GIF still refused; ADR 0014 amended | 299e1e7 |
| 2026-12-14 | Monitoring: logs audited (ids only); runbook "Errors and logs" incl. request URLs with tokens/guest keys in Cloudflare's logs | 76b5340 |
| 2026-12-14 | Copy and layout polish (tautan, akses undangan, forgot-password hint, 3-column catalog) | ef3846c |
| 2026-12-14 | Review fixes (code + UI, both approve): separate read counters (page / wishes / media), immutable browser cache on hits, wishes form kept when the list is limited, "Undangan sedang ramai dibuka" + Muat ulang, danger zone in the admin card (outline triggers), honest deletion copy (cache up to 1 day), R2 leftover keys logged | 9725b7b |
| 2026-12-14 | Test audit (26/33 mutations killed): guard checks the limiter's refusal, range-after-cache and 404-not-cached, shareMessage/publishedThemeId cleared, full PNG signature, script-src pinned, font preload test | f3cec15 |
| 2026-12-14 | Re-reviews approve (code + UI); "Muat ulang" works before hydration (GET form); strict gate green | b320b4c |
| 2026-12-14 | Yato UAT passed for P13a; merged to main; public-read ADR numbered 0020 | 49571b3 |
| 2026-12-14 | P13b: D1 `temukala` (APAC) and R2 `temukala-media` created by Yato; wrangler.jsonc gets the D1 id and the custom domain route | e040dd7 (merged) |
