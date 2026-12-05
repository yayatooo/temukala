# 09 · M8 — Guests & share

- **Status:** ⬜ Not started
- **Lane:** A · **Depends on:** M7

## Tasks
- [ ] Table `guests` (`public_id`); CRUD, search, groups, archive, regenerate `public_id`; copy link + WhatsApp
- [ ] Public `/$weddingSlug/$guestKey` resolves by `public_id` only
- [ ] Tests: unique `public_id` per invitation, duplicate names allowed, cross-invitation guests never resolve

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
