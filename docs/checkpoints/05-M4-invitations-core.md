# 05 · M4 — Invitations core

- **Status:** ⬜ Not started
- **Lane:** A · **Depends on:** M1, M2, M3

## Tasks
- [ ] Table `invitations` (owner, slug, status, draft/published content, activation/expiry, suspension)
- [ ] Slug policy (ADR 0005), single eligibility function (ADR 0002), publish/unpublish
- [ ] Public `/$weddingSlug` + status pages + privacy-safe OG
- [ ] Tests: eligibility matrix, invalid draft cannot publish, draft never public

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
