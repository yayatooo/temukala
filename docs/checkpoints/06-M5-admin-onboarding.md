# 06 · M5 — Admin onboarding

- **Status:** ✅ Done (Yato UAT passed 2026-12-06)
- **Lane:** A · **Depends on:** M4

## Tasks
- [x] Create customer + invitation + invite link; list/search; suspend/activate (account and invitation); edit access end; activation/reset link; rename; audit view; counts; read-only themes
- [x] Tests: 1 invitation per customer (unique index, migration 0004), admin actions audited, admin fns guarded (`admin-fn-guard.test.ts`: every handler starts with `requireAdmin`, and `requireAdmin` refuses customers/anonymous), admins never managed as customers
- [x] Milestone: real customer onboarding possible (Yato UAT passed 2026-12-06)

## Decisions (Yato, 2026-12-06)
1. Pilot access lives on the invitation (`access_expires_at`; one invitation per customer).
2. Default access: no end; the admin may set a last day (inclusive, WIB).
3. Email cannot be changed by the admin (it salts the password key); name only.
4. Admin preview = link to the public page; draft preview comes with the editor (M7).
5. No customer deletion in the pilot (retention still open); suspend instead.

## Product notes from UAT (Yato, 2026-12-06)
- Theme: the admin picks it at onboarding for now (keep). Later the customer chooses the theme themselves (editor, M7 or later); `theme_id` is already separate from the published snapshot.
- Couple names and all invitation content are entered by the customer in the editor (M7); the admin only creates an empty draft and the slug (changeable by the customer before the first publish).
- Open: Yato asked to disable the audit log in production to reduce server load. Not done: audit is PRD ADM-07 (P0) and costs one row in the same D1 batch per admin/customer action (guest page views write nothing). Needs Yato's decision; if kept off, record an ADR. A retention rule (D11) is the alternative for data size.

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
| 2026-12-06 | Implemented; code-review (approve with changes) + ui-audit findings fixed; onboarding race test; order-dependent test fixed (shuffle stress 6/6 full suite) | 1a871b2, 2ae261c, f30eba3, 00173a6 |
| 2026-12-06 | Re-review approved; gate green on 00173a6 (87 tests); Yato UAT passed; merged to main | (merge) |
