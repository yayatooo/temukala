# 02 · M1 — Auth & Access

- **Status:** 🔵 In progress (branch `feat/m1-auth`)
- **Lane:** A · **Depends on:** P1
- **Decided:** Better Auth + admin plugin; email + password with browser-side hashing (Yato, 2026-12-06). ADR drafts in `docs/decision/` await acceptance.

## Tasks
- [ ] Tables: users (role, status), sessions, auth tokens (hashed, single-use, expiry)
- [ ] `requireAdmin` / `requireCustomer` / `requireOwnership` in `src/server/auth-guard.ts`; first-admin seed script
- [ ] UI: `/login`, `/invite/$token`, logout; guards on `admin/` and `dashboard/` layouts; wire `AppShell` into both
- [ ] Tests: token single-use + expiry, role guard, password never logged

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Spike: Better Auth default scrypt = 31 ms hash / 29 ms verify in workerd (Free plan limit 10 ms CPU). Google deferred, passkey rejected (UX); chose browser-side scrypt (N=2^15, r=8) + server HMAC pepper | — |
| 2026-12-06 | ADR drafts: Better Auth; browser-side password hashing. `better-auth@1.7.29` added | see next commit |
