# 0016: Rate-limit public RSVP with the Workers Rate Limiting binding

- **Date:** 2026-12-08
- **Status:** Accepted (Yato, 2026-12-08)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0015 (guest personal links), ADR 0007 (RSVP; not in the repo yet, reconcile when imported), PRD §9 (Guest & RSVP), AC-07, AC-09, `docs/phase-plan.md` M9

## Context

Guests answer the RSVP without an account, on their personal link (ADR 0015: the random 50-bit key is the guest's credential, so guessing another guest's link is not practical). The public endpoint still needs protection against floods: repeated submissions for one guest, and bursts of requests against one invitation (e.g. scripted probing of keys). The pilot runs on the Workers Free plan, where D1 writes are a scarce quota, and M10 (wishes, also on general links) needs the same protection.

## Decision

- Use the **Cloudflare Workers Rate Limiting binding** (`ratelimits` in `wrangler.jsonc`), checked in the server function before any database work.
- Two limits, keyed by the invitation and the guest, **not by IP** (Cloudflare advises against IP keys; guests at one venue or office share an address):
  - `RSVP_GUEST_LIMITER`: 10 submissions per 60 s per guest link (`rsvp:<wedding slug>:<public id>`).
  - `RSVP_INVITATION_LIMITER`: 600 submissions per 60 s per invitation (`rsvp:<wedding slug>`; also counts wrong and malformed keys).
  - Keys use the slug, not the invitation id, so the check runs before any database read.
- A refused request gets a plain "coba lagi sebentar lagi" answer; nothing is written.
- Counting is not stored anywhere; the answer itself is an upsert on `guest_id`, so a retry that does get through never duplicates (AC-07).

## Alternatives Considered

- **Counter table in D1:** exact and easy to test, but every attempt (including spam) costs a D1 write on the Free plan.
- **Durable Objects:** exact global limits, but a new piece of infrastructure for a pilot that does not need exact limits.
- **No rate limit:** the key cannot be guessed and the upsert is idempotent, but floods would still cost Worker CPU and D1 reads, and M10 needs a limit anyway.

## Consequences

- Limits are approximate and per Cloudflare location (eventually consistent): a burst may pass a few requests over the limit. Accepted: the goal is to stop floods, not to meter.
- **Residual risk:** the wedding slug is public, so someone sending more than ~10 requests per second with junk keys can exhaust one invitation's limit and delay its real guests for that minute. The invitation limit is set high (600/min) to make this costly; random keys and slugs each start a fresh guest bucket and still cost a D1 read. Revisit in P13 (e.g. Cloudflare WAF rules) if it is ever observed.
- `wrangler.jsonc` gains two bindings (hotspot, dedicated commit); tests and local dev use Miniflare's implementation.
- **Risk to verify at deploy (P13):** the docs do not state plan availability explicitly. If the binding is not available on the Free plan, fall back to a D1 counter behind the same check function.
- `namespace_id` values must stay unique in the Cloudflare account; M10 adds its own bindings.
