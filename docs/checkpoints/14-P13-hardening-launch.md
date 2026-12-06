# 14 · P13 — Hardening & launch

- **Status:** ⬜ Not started
- **Lane:** — · **Depends on:** All modules
- **Decide before start:** D11 retention, D12 caching

## Tasks
- [ ] Security pass (tenant isolation on every fn), verified D1 backup/restore, error monitoring
- [ ] Measure real sign-in CPU time on Cloudflare (Workers Logs `cpuTime`) after the first deploy; must stay under the Free plan's 10 ms (ADR 0012) — carried over from M1
- [ ] Re-run `bun audit`. Accepted on 2026-12-06: moderate esbuild advisory (GHSA-67mh-4wv8-2f99) in esbuild 0.18.20, pulled in only by `drizzle-kit` → `@esbuild-kit/*` (dev CLI, not deployed, dev-server API unused). Re-check whenever drizzle-kit is updated.
- [ ] LCP on mid-range Android, WCAG 2.2 AA on core flows, real-device WhatsApp preview
- [ ] Missing brand assets in place (symbol, white logo, favicon set, apple-touch-icon, og-brand) — carried over from P1
- [ ] Runbook deploy + rollback, custom domain, manual UAT AC-01..AC-12, pilot launch

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | esbuild advisory via drizzle-kit accepted for now (Yato); re-check on drizzle-kit update | — |
