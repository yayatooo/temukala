# NNNN: Public invitation availability (single eligibility function)

- **Date:** 2026-12-06
- **Status:** Accepted (Yato, 2026-12-06) — provisional until ADR 0002 is imported, then reconcile
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0002 (eligibility; not in the repo yet), PRD §9 and §7.3, docs/checkpoints/05-M4-invitations-core.md

## Context

A public invitation (`/$weddingSlug`) must only show when every business rule allows it, and must never leak draft or private content (AC-04, AC-05, AC-10). PRD §9 says expiry must not depend on scheduled jobs alone: every public request checks eligibility. Yato defined the link expiry rule on 2026-12-06 (2–7 days after the last event, chosen by the couple, default 7). ADR 0002 already covers eligibility but is not in the repo yet.

## Decision

One pure function in `features/invitations` decides public availability; every public read goes through it, nothing else checks "is published".

An invitation is **available** only when all hold, checked at request time:

1. It is published (has a published snapshot).
2. It is not suspended by an admin.
3. The owner's account is not suspended (banned).
4. The pilot access has not ended (`access_expires_at` empty = no end; set by admin, M5).
5. The link has not expired: end of day (in the last event's time zone) of the last event's date + `link_expiry_days` (2–7, default 7).

Otherwise the reason is reported, and the public page shows only a status message, never content:

- `ended` (rule 5): "Undangan ini sudah berakhir. Terima kasih atas doa dan kehadiran Anda."
- everything else, including drafts and unknown slugs: "Undangan belum tersedia. Silakan hubungi pengirim undangan." Drafts are indistinguishable from unknown slugs.

Guests see the **published snapshot**; draft edits never appear until the next publish. Unpublishing keeps the snapshot stored but unavailable; a new publish overwrites it. Public invitation pages send `Cache-Control: no-store` (D12 caching is open) and `noindex` (no public directory).

## Alternatives Considered

- **Status column updated by a scheduled job:** rejected; PRD requires request-time checks, and a missed job would expose ended invitations.
- **Different messages for suspended vs. draft:** rejected; it would reveal that an invitation exists.
- **Delete the snapshot on unpublish:** rejected; keeping it is harmless (unavailable) and simplifies republishing.

## Consequences

- **Positive:** one place to audit; changes to rules (e.g. renewal, commercial plans) happen in one function with a test matrix.
- **Negative / Trade-offs:** each public request reads the invitation and its owner; with `no-store`, no edge caching until D12 is decided. Must be reconciled with ADR 0002 when imported.
