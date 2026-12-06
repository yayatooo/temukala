# NNNN: Wedding slug policy

- **Date:** 2026-12-06
- **Status:** Accepted (Yato, 2026-12-06) — provisional until ADR 0005 is imported, then reconcile
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0005 (slug policy; not in the repo yet), PRD §9 (Guest & RSVP), `src/shared/constants.ts` (`RESERVED_SLUGS`)

## Context

Each invitation is reached at `temukala.craftbygrace.com/<slug>`. Slugs are shared in messages, so they must be stable, readable and must not collide with app routes. PRD §9: wedding slugs are globally unique; changing a slug after publishing needs a redirect policy and is not a pilot baseline. ADR 0005 covers this but is not in the repo yet.

## Decision

- Format: lowercase `a-z`, digits and single hyphens; 3–60 characters; no leading/trailing hyphen. Input is normalised (lowercase, accents removed, spaces and other characters to hyphens).
- Not allowed: any value in `RESERVED_SLUGS` (app routes such as `admin`, `api`, `login`, `invite`).
- Globally unique, enforced by a unique index in the database.
- Suggested automatically from the couple's nicknames (e.g. `anin-adit`); if taken, a numeric suffix is added (`anin-adit-2`, `anin-adit-3`, …).
- Can be changed only before the first publish. After that it is fixed (no redirects in the pilot).

## Alternatives Considered

- **Random slugs:** rejected; links are shared by people and should be readable.
- **Allow changes after publishing with redirects:** deferred (PRD: not a pilot baseline).

## Consequences

- **Positive:** predictable, readable links; no collisions with app routes.
- **Negative / Trade-offs:** a typo found after publishing cannot be fixed in the pilot (unpublish does not reopen slug editing). Must be reconciled with ADR 0005 when imported.
