# 10 · M9 — RSVP

- **Status:** ⬜ Not started
- **Lane:** A · **Depends on:** M8
- **Decide before start:** Rate-limit mechanism (ADR)

## Tasks
- [ ] Table `rsvps` (unique guest → upsert); form on personal link only; monitoring separate from guest count
- [ ] Tests: idempotent upsert / retries never duplicate; general link cannot RSVP

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
