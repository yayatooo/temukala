# 02 · M1 — Auth & Access

- **Status:** ✅ Done (2026-12-06, PR #1)
- **Lane:** A · **Depends on:** P1
- **Decided:** Better Auth + admin plugin; email + password with browser-side hashing (Yato, 2026-12-06): ADR 0011, ADR 0012.

## Tasks
- [x] Tables via Better Auth (user with role/banned, session, account, verification with hashed tokens, rate_limit); migration `0000_init_auth`
- [x] `requireAdmin` / `requireCustomer` / `requireOwnership` in `src/server/auth-guard.ts`; first admin via `POST /api/setup/admin` (token-gated, refuses once an admin exists) instead of a seed script
- [x] UI: `/login`, `/invite/$token`, logout; guards on `admin/` and `dashboard/` layouts; `AppShell` wired into both
- [x] Tests: token single-use + expiry, link revocation, raw-password rejection, role guards, cross-customer ownership, banned users, password key never logged, setup token, bootstrap (24 tests, mutation-checked)
- [x] Runtime check over HTTP on `bun run dev`: setup 404 without token / 201 with token / 409 second time; invite page shows email, bogus token shows expired state; set password 200, link reuse 400; sign-in 200 (HttpOnly, SameSite=Lax); /admin 200 for admin, /dashboard → /admin, anonymous → /login; raw password 401; 6th wrong sign-in from one IP → 429; sign-out invalidates the session. Local test data removed afterwards
- [ ] ~~Measure real sign-in CPU time on Cloudflare~~ → carried over to P13 (needs the first deploy)
- [x] PR #1 → review → Yato UAT (phone + desktop, confirmed) → merged (`a07140c`); ADRs numbered 0011 and 0012

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Spike: Better Auth default scrypt = 31 ms hash / 29 ms verify in workerd (Free plan limit 10 ms CPU). Google deferred, passkey rejected (UX); chose browser-side scrypt (N=2^15, r=8) + server HMAC pepper | — |
| 2026-12-06 | ADR drafts: Better Auth; browser-side password hashing. `better-auth@1.7.29` added | `e74f8bb` |
| 2026-12-06 | Server core (`ee4f953`); routes, forms, guards, AppShell wiring, runbook | `d1735f5` |
| 2026-12-06 | Runtime HTTP check passed after omp's dev server was stopped (omp had been running in the same folder) | — |
| 2026-12-06 | Pre-push skills pass (code-review, ui-audit, test-rules). Fixed: account enumeration via sign-in (non-key input threw 500 for unknown emails only) with a before-hook giving byte-identical 401s; format-check test; link revocation scope pinned; setup conflicts → 409; admin `set-email` removed; precise form errors, expired-link state on submit, read-only labelled email, focus on first invalid field, sign-out guard, login noindex; memoized test key derivation (parallel stress 8/8) | `15bb1e9` |
| 2026-12-06 | Local dev seeder for manual UAT (`bun run db:seed:local`): admin + customer via production code paths, DEV-only endpoint (absent from production bundle, verified), idempotent; both accounts verified over HTTP | `a5f0eca` |
| 2026-12-06 | M1 merged (PR #1, `a07140c`); UAT confirmed by Yato; ADRs numbered 0011/0012; dev seeder follows in the closeout PR. Open: real Cloudflare CPU time after first deploy | — |
