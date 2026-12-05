# 02 · M1 — Auth & Access

- **Status:** 🔵 In progress (branch `feat/m1-auth`)
- **Lane:** A · **Depends on:** P1
- **Decided:** Better Auth + admin plugin; email + password with browser-side hashing (Yato, 2026-12-06). ADR drafts in `docs/decision/` await acceptance.

## Tasks
- [x] Tables via Better Auth (user with role/banned, session, account, verification with hashed tokens, rate_limit); migration `0000_init_auth`
- [x] `requireAdmin` / `requireCustomer` / `requireOwnership` in `src/server/auth-guard.ts`; first admin via `POST /api/setup/admin` (token-gated, refuses once an admin exists) instead of a seed script
- [x] UI: `/login`, `/invite/$token`, logout; guards on `admin/` and `dashboard/` layouts; `AppShell` wired into both
- [x] Tests: token single-use + expiry, link revocation, raw-password rejection, role guards, cross-customer ownership, banned users, password key never logged, setup token, bootstrap (22 tests, mutation-checked)
- [ ] Runtime check over HTTP (bootstrap → set password → sign in → guards → rate limit → sign out) — blocked: another dev server (omp) holds the project's Vite lock
- [ ] Measure real CPU time of sign-in on Cloudflare after first deploy (Workers Logs `cpuTime`)
- [ ] PR → Codex review → Yato UAT (phone + desktop) → merge; number the two ADRs at merge

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Spike: Better Auth default scrypt = 31 ms hash / 29 ms verify in workerd (Free plan limit 10 ms CPU). Google deferred, passkey rejected (UX); chose browser-side scrypt (N=2^15, r=8) + server HMAC pepper | — |
| 2026-12-06 | ADR drafts: Better Auth; browser-side password hashing. `better-auth@1.7.29` added | `e74f8bb` |
| 2026-12-06 | Server core (`ee4f953`); routes, forms, guards, AppShell wiring, runbook | see next commit |
