# 10 · M9 — RSVP

- **Status:** ✅ Done · merged to `main`
- **Lane:** A · **Depends on:** M8, M8a
- **Decided before start:** rate-limit mechanism (ADR 0016, `docs/decision/0016-rsvp-rate-limit-workers-binding.md`)

## Expected output
- **Guest (personal link only):** the RSVP section shows a form: Hadir / Tidak hadir and, when attending, the number of people (1 up to the guest's limit). Sending again updates the same answer; the page shows the current answer and lets the guest change it while the invitation is available. The general link shows no form, only a note to use the personal link.
- **Customer, guest form:** "Jumlah orang maksimal" per guest (1–10, default 2).
- **Customer, guest page:** summary (Belum menjawab · Hadir: N tamu, M orang · Tidak hadir), RSVP status per guest, filter by status. Archived guests are left out of the counts. Dashboard shows the same summary.
- Permanent delete is refused for a guest who answered (keeps the RSVP history, CUS-05).

## Decisions (Yato, 2026-12-08)
1. Rate limit: Cloudflare Workers Rate Limiting binding (no D1 writes for counting). Keys per guest and per invitation, not per IP (Cloudflare advises against IP keys; many guests share one network at a venue).
2. RSVP only on personal links (ADR 0015 key is the guest's credential).
3. Attendee limit per guest (1–10, default 2).
4. Monitoring on the guest page (and the dashboard summary); no separate RSVP page.

Proposed details (reported to Yato): answers accepted while the invitation is available (the link-expiry rule ends them); one effective answer per guest (upsert on `guest_id`); no message field (wishes are M10); the customer cannot answer on a guest's behalf yet; a guest's attendee limit cannot be lowered below the people they already confirmed; limits 10/min per guest link and 600/min per invitation (high because the slug is public).

## Tasks
- [x] Migration 0009: table `rsvp` (unique `guest_id`, attending, attendees, timestamps); `guest.max_attendees` (1–10, default 2)
- [x] `wrangler.jsonc`: rate-limit bindings (dedicated commit)
- [x] Public submit (eligibility → rate limit → guest by key → validate → upsert); personal page shows the form and the current answer
- [x] Guest page/dashboard monitoring; max attendees in the guest form; delete refused with an answer
- [x] Tests: upsert idempotent / retries never duplicate (AC-07, AC-09), general link and wrong/archived/other-invitation keys cannot answer, attendee limit, unavailable invitation or disabled section refused, counts exclude archived, isolation, rate-limit decisions
- [x] Milestone: Yato UAT on phone + desktop

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Decisions recorded; branch created | — |
| 2026-12-08 | Implemented: migration 0009, rate-limit bindings, public submit + form, guest page/dashboard monitoring, max attendees | dcba52c, 2d0682e, 7617d73 |
| 2026-12-08 | Code review (one required: non-deterministic binding test) and UI audit (focus, contrast, copy) fixed; invitation limit raised to 600/min, `below_rsvp` rule; mutation checks 17/17 killed; shuffled stress 5/5 | 41e3f23, 73f1990, 00c1a04, b94260b (re-review approved; 00c1a04 alone fails lint, fixed in b94260b) |
| 2026-12-08 | Yato UAT passed; ADR 0016 (RSVP rate limit); strict gate green; merged to `main` | merge commit |
