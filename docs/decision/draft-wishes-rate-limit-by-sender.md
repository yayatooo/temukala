# NNNN: Rate-limit public wishes by sender (IP on the general link)

- **Date:** 2026-12-08
- **Status:** Accepted (Yato, 2026-12-08)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0016 (RSVP rate limit, extended here), ADR 0015 (guest personal links), PRD PUB-05, `docs/phase-plan.md` M10

## Context

Wishes (M10) can be sent from the general link, where the sender has no account and no link key. ADR 0016 keys RSVP limits by guest link and invitation, never by IP, because guests at one venue share an address. For anonymous wishes there is nothing else to tell senders apart, and a per-invitation limit alone lets one spammer use up a wedding's allowance for everyone.

## Decision

- Same mechanism as ADR 0016 (Workers Rate Limiting binding, checked before any database work), with three new bindings, checked from the narrowest key to the widest so a refused sender never uses up the invitation's budget:
  1. `WISH_IP_LIMITER`: 30 per 60 s per client address and invitation (`wish:<slug>:ip:<IPv4>` or `wish:<slug>:ip6:<IPv6 /64>`), on every request. Made-up link keys cannot dodge it; IPv6 is counted per /64 because one connection usually holds a whole /64; generous because guests at one venue share an address.
  2. `WISH_SENDER_LIMITER`: 5 per 60 s per sender: the link key on a personal link (`wish:<slug>:<public id>`), the IP on the general link (same key as above).
  3. `WISH_INVITATION_LIMITER`: 600 per 60 s per invitation (`wish:<slug>`), high for the same reason as ADR 0016 (the slug is public).
- One address (or IPv6 /64) can therefore send at most 30 requests a minute to an invitation, far below its 600 budget. A filled honeypot stops right after the address check, so bots do not use up the sender or invitation budget.
- The IP is used only as a rate-limit key: it is never stored, logged, or shown.
- Further protection: a honeypot field (a filled honeypot is answered like a success and nothing is stored), length limits, and at most 1,000 visible wishes per invitation (hidden ones do not count; showing hidden wishes again may take the total past 1,000, which is harmless). The customer can hide any wish.
- `wrangler.jsonc` gains three bindings in dedicated commits.

## Alternatives Considered

- **Per invitation only (as RSVP):** one spammer could block a wedding's wishes for everyone.
- **CAPTCHA (e.g. Turnstile):** stronger, but a new service and friction for every guest; revisit if spam is observed.
- **Moderation before showing:** chosen against by Yato (wishes appear at once; hide afterwards).

## Consequences

- Guests sharing one IP (venue WiFi) share 5 general-link wishes and 30 requests in total a minute; generous enough for a wedding.
- Without the `CF-Connecting-IP` header (local development) all general-link senders share one bucket.
- The plan-availability risk recorded in ADR 0016 applies here too.
- **Residual risk, accepted for the Free Pilot:** an attacker with many real addresses (a botnet, or many IPv4 addresses / IPv6 /64s) can still use up an invitation's 600-per-minute budget for a while, or post many wishes. Hidden wishes do not count toward the 1,000 cap, so spam cannot fill an invitation for good; hiding them one by one is the remedy for now. Revisit with Cloudflare WAF rules or Turnstile (P13) if it is observed.
