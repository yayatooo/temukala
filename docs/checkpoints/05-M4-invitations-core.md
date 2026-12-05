# 05 · M4 — Invitations core

- **Status:** ⬜ Not started
- **Lane:** A · **Depends on:** M1, M2, M3

## Requirement: public invitation link expiry (Yato, 2026-12-06)
- Guest links (general and personal) work from publish until an expiry date the couple chooses: **2 to 7 days after the last event**. Example: event 10 Jan → expiry between 12 and 17 Jan.
- Default when not chosen: **7 days** after the last event.
- With several events (e.g. akad 10 Jan, resepsi 11 Jan), count from the **last** event.
- The couple may change the expiry within the 2–7 day window while the link is still active.
- After expiry, no content is exposed; the page shows: *"Undangan ini sudah berakhir. Terima kasih atas doa dan kehadiran Anda."*
- **Open:** does RSVP close at link expiry, or at its own deadline (e.g. the day before the event)?
- Must be reconciled with ADR 0002 (eligibility; not yet in the repo) and the PRD "Activation & expiry" decision. Account-level pilot access expiry is a separate rule.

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
