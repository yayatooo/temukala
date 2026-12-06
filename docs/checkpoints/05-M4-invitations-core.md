# 05 · M4 — Invitations core

- **Status:** ✅ Done (Yato UAT passed 2026-12-06)
- **Lane:** A · **Depends on:** M1, M2, M3

## Requirement: public invitation link expiry (Yato, 2026-12-06)
- Guest links (general and personal) work from publish until an expiry date the couple chooses: **2 to 7 days after the last event**. Example: event 10 Jan → expiry between 12 and 17 Jan.
- Default when not chosen: **7 days** after the last event.
- With several events (e.g. akad 10 Jan, resepsi 11 Jan), count from the **last** event.
- The couple may change the expiry within the 2–7 day window while the link is still active.
- After expiry, no content is exposed; the page shows: *"Undangan ini sudah berakhir. Terima kasih atas doa dan kehadiran Anda."*
- **Open:** does RSVP close at link expiry, or at its own deadline (e.g. the day before the event)?
- Recorded in the provisional ADR draft *public invitation availability* (to reconcile with ADR 0002 once imported). Account-level pilot access expiry (`access_expires_at`, empty = no end) is a separate rule.
- Not yet built: the couple's UI to change the expiry (editor, M7). The column, the 2–7 range (service + DB CHECK) and the calculation exist.

## Tasks
- [x] Table `invitation` (migration 0003): owner, unique slug, theme, draft + published snapshot, link expiry days (CHECK 2–7), suspension, pilot access
- [x] Slug policy (draft ADR, provisional for 0005), single eligibility function `getPublicAvailability` (draft ADR, provisional for 0002), publish/unpublish with ownership + audit
- [x] Public `/$weddingSlug` + status pages (Indonesian error fallback) + privacy-safe OG, `no-store`, `noindex`
- [x] Tests: eligibility matrix, link expiry boundaries, invalid draft cannot publish, draft never public, tenant isolation, owner ban via join, corrupt snapshot/unknown theme, dev seed states
- [x] Dev seed: 4 sample invitations (runbook §3d)
- [x] Pre-merge skills on the final commit (code-review ×2, ui-audit, test-rules, verify) · Yato UAT · merge; Codex review not recorded for this branch

## Follow-ups (not blocking)
- Public page: a temporary server error (e.g. D1 outage) shows "belum tersedia" and is not logged; consider a "coba lagi nanti" state + server logging (copy needs Yato's approval).
- Before content schemaVersion 2: plan an upgrade for stored published snapshots, otherwise old snapshots become unavailable.

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-06 | Implemented; internal code-review + ui-audit findings fixed; mutation checks (1 equivalent survivor: `result.data` vs draft); stress 8/8 | 1bd2b5f, 5b4d0fe |
| 2026-12-06 | Re-review of fixes approved; nits fixed; Yato UAT passed; merged to main | (this commit) |
