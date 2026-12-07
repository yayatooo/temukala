# 08 · M7 — Customer editor & publish

- **Status:** 🟡 Implemented, in review · branch `feat/m7-editor`
- **Lane:** A · **Depends on:** M6

## Tasks
- [x] Customer dashboard (state from the eligibility function, public link + copy, days to the event, pilot access), structured editor (one page, collapsible sections, toggles), theme switch with "Tidak tampil di tema ini", full-page draft preview (`/preview`, owner only, noindex, no-store), publish/unpublish, slug edit before first publish, link expiry 2–7 days
- [x] Debounced draft autosave via `useMutation` (not optimistic), revision check against other devices (`draft_revision`, migration 0006), media references limited to the customer's own ready media of the right kind
- [x] Live "complete before publishing" list from `publishableContentSchema` (same schema the server enforces)
- [x] Tests: editor services (autosave, conflict, foreign/pending/wrong-kind media, isolation, AC-03 theme switch, AC-05 draft privacy, slug lock, link expiry), general server-function guard (every fn checks the role first unless listed as public)
- [ ] Milestone: customer publishes on their own (Yato UAT)

## Open product question
- Link expiry after it ended: `setLinkExpiryDays` refuses only while the state is "link ended". After unpublishing (state becomes draft) the days can be raised and the invitation republished; changing event dates also moves the expiry. Is that acceptable, or should the expiry be frozen once it ended? (code-review O9, for Yato)

## Decisions (Yato, 2026-12-07)
1. Editor: one page with collapsible sections.
2. Two devices: revision check with a warning (no silent overwrite).
3. Gift section shown in the editor (max 3 accounts).
4. Preview: full page in a new tab.

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-07 | Implemented (backend 8794aa1, UI); dev seed now strips fixture media and removes sample media before replacing an invitation | 8794aa1 + UI commit |
| 2026-12-07 | Review fixes: autosave redesigned (pending state at once, `flush()` before publish/preview, save on leaving, beforeunload warning, serialized saves, failed saves retried), end time can be cleared, slug change race-safe, per-slot media kind, first publish confirmed, missing-items list below the bar with correct item numbers, accordion headings, on/off badges, confirmed item removal, audio previews, 'tautan' wording, full public URL from the server, calendar-day countdown, guard test also catches hidden/route-level server functions | a04b28c |
| 2026-12-07 | Re-review approved; follow-ups: failed save on leaving the editor is reported, first-publish dialog only opens when publishing can succeed, preview handles blocked/closed tabs | follow-up commit |
| 2026-12-07 | Re-review approved; follow-ups: failed save on leaving the editor is reported, first-publish dialog only opens when publishing can succeed, preview handles blocked/closed tabs | follow-up commit |
| 2026-12-07 | One full run had 5 scrypt tests stall ~119 s together (system pause, not logic); rerun 190/190 and shuffled stress of auth/customers/invitations 6/6 | — |
