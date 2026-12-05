# 02 · M1 — Auth & Access

- **Status:** ⬜ Not started
- **Lane:** A · **Depends on:** P1
- **Decide before start:** Auth library (spike + ADR)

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
