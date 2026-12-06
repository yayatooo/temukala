# 03 · M2 — Audit

- **Status:** 🔵 In progress (branch `feat/m2-audit`)
- **Lane:** A · **Depends on:** M1

## Tasks
- [x] Table `audit_log` (migration `0001_audit_log`) with indexes on time, target, actor; no foreign keys so entries outlive actors/targets
- [x] Append-only enforced by DB triggers (migration `0002_audit_log_append_only`)
- [x] `recordAudit()` / `auditInsert()` (for `db.batch`) in `audit.service.ts`, called from services only; metadata rejects secret/personal keys
- [x] Retro-fit: password link creation (actor, purpose, expiry; never token/URL/email) and first-admin bootstrap (system) are audited; `createPasswordLink` now requires an actor
- [x] Tests: stored fields, secret-key rejection, append-only (UPDATE/DELETE rejected), link audit without token/URL/email, first admin by system (mutation-checked)
- [ ] Skills pass (code-review, test-rules; ui-audit N/A: no UI) → PR → Codex review → merge

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Decisions (Yato): audit only existing M1 actions now; no sign-in logging; no secrets/PII in metadata; append-only, kept until D11; audit failure fails the request | — |
