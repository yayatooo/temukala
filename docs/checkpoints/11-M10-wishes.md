# 11 · M10 — Wishes

- **Status:** 🔵 In progress · branch `feat/m10-wishes`
- **Lane:** A · **Depends on:** M9
- **Rate limit:** ADR draft `docs/decision/draft-wishes-rate-limit-by-sender.md` (extends ADR 0016)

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

Proposed details (reported to Yato): separate "Ucapan" page in the dashboard; limits 5/min per sender (IP on the general link, link key on personal links) and 120/min per invitation; a guest with a wish cannot be deleted permanently (same as an RSVP).

## Tasks
- [ ] Migration 0010: table `wish` (guest_id nullable + unique, hidden_at)
- [ ] `wrangler.jsonc`: wish rate-limit bindings (dedicated commit)
- [ ] Public submit + list (eligibility, rate limit, honeypot, cap, upsert for personal links)
- [ ] Customer page "Ucapan" with hide/show; dashboard count; guest delete refused with a wish
- [ ] Tests: hidden wishes never public, validation + honeypot, personal upsert keeps hidden state, general link creates new wishes, cap, unavailable invitation / section off refused, isolation, rate-limit decisions
- [ ] Milestone: full end-to-end journey (Yato UAT)

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Decisions recorded; branch created | — |
