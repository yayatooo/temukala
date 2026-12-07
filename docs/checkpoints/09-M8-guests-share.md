# 09 · M8 — Guests & share

- **Status:** 🔵 In progress · branch `feat/m8-guests`
- **Lane:** A · **Depends on:** M7

## Expected output
- Customer page `/dashboard/guests`: add, edit, search, filter by group, archive/restore, delete permanently, regenerate a guest's link; copy link and "Bagikan via WhatsApp" with a personal message.
- Public `/$weddingSlug/$guestKey`: same eligibility function as `/$weddingSlug`; a valid key shows "Kepada Yth. [nama tamu]" on the cover. An unknown, archived, or other invitation's key shows the general invitation without a name (never a guest record, never an error that confirms the guest exists).
- Dashboard shows the number of guests (CUS-01). RSVP, attendee limits and monitoring stay in M9.

## Decisions (Yato, 2026-12-07)
1. Guest link = name decoration + random code, e.g. `/anin-adit/budi-santoso-k7fq2x`. Lookup uses only the random code (`public_id`, unique per invitation); the name part is cosmetic, so duplicate names are fine and renaming a guest keeps the link working. Regenerate gives a new code and the old link stops showing the name.
2. WhatsApp: no phone number stored. The button opens WhatsApp with the personal message; the customer picks the contact.
3. Removing a guest: archive (hidden from the active list, link stops personalizing, can be restored) plus permanent delete. From M9 on, permanent delete is refused for guests with an RSVP.
4. Groups: free text with suggestions from groups already used, filterable. No groups table.

To decide during M8 (proposed, not blocking): guest name max length; guest cap per invitation (proposed 1,000, Workers Free quotas); WhatsApp message wording. ADRs 0006/0007 are referenced by the plan but not in the repo; the guest-key choice above will be recorded as a new ADR at merge.

Out of scope: CSV import/export (PRD §7.4), RSVP and its authorization (M9), guest names in OG/social previews (brand §08).

## Tasks
- [ ] Table `guest` (`invitation_id`, `name`, `group`, `public_id`, `archived_at`; unique `(invitation_id, public_id)`); CRUD, search, groups, archive, regenerate `public_id`; copy link + WhatsApp
- [ ] Public `/$weddingSlug/$guestKey` resolves by `public_id` only
- [ ] Tests: unique `public_id` per invitation, duplicate names allowed, cross-invitation guests never resolve (AC-06), archived guests never resolve, customer isolation (AC-02)

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-07 | Decisions recorded; branch created | — |
