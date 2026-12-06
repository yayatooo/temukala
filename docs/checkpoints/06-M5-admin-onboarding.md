# 06 · M5 — Admin onboarding

- **Status:** 🟡 Implemented, in review · branch `feat/m5-admin-onboarding`
- **Lane:** A · **Depends on:** M4

## Tasks
- [x] Create customer + invitation + invite link; list/search; suspend/activate (account and invitation); edit access end; activation/reset link; rename; audit view; counts; read-only themes
- [x] Tests: 1 invitation per customer (unique index, migration 0004), admin actions audited, admin fns guarded (`admin-fn-guard.test.ts`: every handler starts with `requireAdmin`, and `requireAdmin` refuses customers/anonymous), admins never managed as customers
- [ ] Milestone: real customer onboarding possible (Yato UAT)

## Decisions (Yato, 2026-12-06)
1. Pilot access lives on the invitation (`access_expires_at`; one invitation per customer).
2. Default access: no end; the admin may set a last day (inclusive, WIB).
3. Email cannot be changed by the admin (it salts the password key); name only.
4. Admin preview = link to the public page; draft preview comes with the editor (M7).
5. No customer deletion in the pilot (retention still open); suspend instead.

## Follow-ups (not blocking)
- Better Auth admin role still has `ban`, `delete`, `set-role`, `update`, `set-password` on `/api/auth/admin/*` (since M1). M5 does not use them; an admin could call them over HTTP without an audit entry. Trim in a dedicated auth task.
- If the compensating account delete itself fails during onboarding, a customer without an invitation remains (no admin action to add one); repair manually. Very unlikely.
- `getAdminOverview` loads all customers (fine for the pilot scale).

## Notes
- TanStack Query is installed but not wired (needs an SSR integration dependency); admin data uses route loaders + `router.invalidate()`, as AGENTS.md §10 allows.
- PRD ADM-03 (wedding management) is covered by the combined customer list (one invitation per customer) and the detail page.

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Implemented; code-review (approve with changes) + ui-audit findings fixed; onboarding race test; order-dependent test fixed (shuffle stress 6/6 full suite) | 1a871b2, 2ae261c + fixes |
