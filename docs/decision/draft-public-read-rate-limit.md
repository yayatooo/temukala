# NNNN: Rate-limit public reads per address; cache media files at the edge

- **Date:** 2026-12-14
- **Status:** Accepted (Yato, 2026-12-14: D12)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0016 (RSVP rate limit), ADR 0017 (wishes rate limit), ADR 0014 (media serving), ADR 0002 (eligibility), PRD AC-10, `docs/checkpoints/14-P13-hardening-launch.md` (D12)

## Context

D12 (caching) was open until P13. Invitation pages must stop showing at once when an
invitation ends or is suspended (AC-10), so caching the pages would need purges or accept a
delay. Without caching, every page open reads D1, and every media file reads D1 and R2: one
source looping over `/<slug>` or a media URL could drain the Free plan's daily quotas and take
every invitation down for the day.

## Decision

- **Pages stay `no-store`** (no edge or browser cache), as before.
- **Per-address limit on public reads** with a Workers Rate Limiting binding (no new service):
  - `PUBLIC_PAGE_LIMITER` 300 / 60 s per IP (/64 for IPv6), with separate counters for opening
    an invitation (`getPublicInvitation`) and its wish list (`listWishesFn`), so one open
    counts once per counter; over it the page shows "Undangan sedang ramai dibuka" (the same for
    every slug), or the wish list says to come back while the form keeps working.
  - `MEDIA_LIMITER` 1200 / 60 s per IP for `/api/media/*`, counted only on cache misses;
    over it the route answers 429.
  - Generous on purpose: many guests share one mobile carrier address (CGNAT).
- **Media files are cached per data centre** (Cache API, named cache `media`), for one day
  (the browser copy stays immutable, ADR 0014). Range requests (audio seeking) are not cached.

## Alternatives Considered

- **Short page cache (60 s):** fewer reads, but ending, suspension and publishing would show
  late; AC-10 would need an exception.
- **Cloudflare WAF rate-limiting rules:** no code, but configured outside the repo and limited
  on the Free plan; can be added later on top.

## Consequences

- Limits are per Cloudflare location and approximate (like ADRs 0016/0017).
- A deleted media file can still be served from a data centre's cache for up to a day; browser
  copies already behaved like this (ADR 0014).
- Two more rate-limit namespaces (1106, 1107) must be unique in the Cloudflare account.
- Cache hits are not rate-limited (they cost no D1/R2 reads) but still count against the Workers
  daily request quota; only a WAF rule could limit them.
- The Cache API works on the custom domain only, not on `*.workers.dev`.
