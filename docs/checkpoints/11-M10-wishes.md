# 11 · M10 — Wishes

- **Status:** ✅ Done · merged to `main`
- **Lane:** A · **Depends on:** M9
- **Rate limit:** ADR 0017 (`docs/decision/0017-wishes-rate-limit-by-sender.md`, extends ADR 0016)

## Expected output
- **Guests:** the "Ucapan & doa" section (shown when the invitation's RSVP section and "tampilkan ucapan" are on) lists visible wishes, newest first, with "Tampilkan lebih banyak". A form to send a wish:
  - personal link: the name comes from the guest list and cannot be changed; one wish per guest, sending again updates it;
  - general link: the guest types a name; every send is a new wish.
- **Customer:** new dashboard page "Ucapan": all wishes (also hidden ones), hide / show again, filter shown/hidden; count on the dashboard.
- **Spam protection:** honeypot field, length limits (name 60, message 500), at most 1,000 wishes per invitation, rate limits (below). A wish a customer hid stays hidden when the guest edits it.

## Decisions (Yato, 2026-12-08)
1. Wishes appear at once; the customer can hide (and show again).
2. Name: from the guest list on personal links (fixed); typed on the general link.
3. One wish per personal link (editable); unlimited on the general link (rate-limited, capped).
4. Rate limit for the general link keyed by IP + invitation, generous (guests at one venue share an IP).

Proposed details (reported to Yato): separate "Ucapan" page in the dashboard; limits checked per IP (30/min, every request), per sender (5/min: link key, or IP on the general link) and per invitation (600/min); a guest with a wish cannot be deleted permanently (same as an RSVP); the dashboard shows visible and hidden counts.

## Tasks
- [x] Migration 0010: table `wish` (guest_id nullable + unique, hidden_at)
- [x] `wrangler.jsonc`: wish rate-limit bindings (dedicated commit)
- [x] Public submit + list (eligibility, rate limit, honeypot, cap, upsert for personal links)
- [x] Customer page "Ucapan" with hide/show; dashboard count; guest delete refused with a wish
- [x] Tests: hidden wishes never public, validation + honeypot, personal upsert keeps hidden state, general link creates new wishes, cap, unavailable invitation / section off refused, isolation, rate-limit decisions
- [x] Milestone: full end-to-end journey (Yato UAT)

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Decisions recorded; branch created | — |
| 2026-12-08 | Implemented: migration 0010, wish bindings, public section + submit/list, Ucapan page, dashboard count | 2b20e51, 531c430, 70bdcb1 |
| 2026-12-08 | Code review (required: made-up link keys could exhaust an invitation's limit) fixed with IP → sender → invitation order and a per-IP binding; UI audit fixes; mutation checks 18/18 killed; shuffled stress 5/5 | 403c7fa, 7cc7bdc |
| 2026-12-08 | Re-review: IPv6 counted per /64, cap counts visible wishes only, honeypot stops after the address check; residual risk in the ADR; re-review approved; mutation checks 22/22 killed | b3d0552 |
| 2026-12-08 | Yato UAT passed (incl. full end-to-end journey); ADR 0017 (wishes rate limit); strict gate green; merged to `main` | merge commit |
