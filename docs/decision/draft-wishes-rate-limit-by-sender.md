# NNNN: Rate-limit public wishes by sender (IP on the general link)

- **Date:** 2026-12-08
- **Status:** Accepted (Yato, 2026-12-08)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0016 (RSVP rate limit, extended here), ADR 0015 (guest personal links), PRD PUB-05, `docs/phase-plan.md` M10

## Context

Wishes (M10) can be sent from the general link, where the sender has no account and no link key. ADR 0016 keys RSVP limits by guest link and invitation, never by IP, because guests at one venue share an address. For anonymous wishes there is nothing else to tell senders apart, and a per-invitation limit alone lets one spammer use up a wedding's allowance for everyone.

## Decision

- Same mechanism as ADR 0016 (Workers Rate Limiting binding, checked before any database work), with two new bindings:
  - `WISH_SENDER_LIMITER`: 5 wishes per 60 s per sender. The sender is the link key on a personal link (`wish:<slug>:<public id>`) and the client IP on the general link (`wish:<slug>:ip:<CF-Connecting-IP>`).
  - `WISH_INVITATION_LIMITER`: 120 wishes per 60 s per invitation (`wish:<slug>`).
- The IP is used only as a rate-limit key: it is never stored, logged, or shown.
- Further protection: a honeypot field (a filled honeypot is answered like a success and nothing is stored), length limits, and at most 1,000 wishes per invitation. The customer can hide any wish.

## Alternatives Considered

- **Per invitation only (as RSVP):** one spammer could block a wedding's wishes for everyone.
- **CAPTCHA (e.g. Turnstile):** stronger, but a new service and friction for every guest; revisit if spam is observed.
- **Moderation before showing:** chosen against by Yato (wishes appear at once; hide afterwards).

## Consequences

- Guests sharing one IP (venue WiFi) share 5 wishes a minute; generous enough for a wedding, and personal links are not affected.
- Without the `CF-Connecting-IP` header (local development) all general-link senders share one bucket.
- `wrangler.jsonc` gains two bindings (dedicated commit). The plan-availability risk recorded in ADR 0016 applies here too.
