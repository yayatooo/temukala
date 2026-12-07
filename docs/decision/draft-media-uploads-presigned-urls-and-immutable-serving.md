# NNNN: Media uploads with presigned R2 URLs, verified on confirm, served immutable

- **Date:** 2026-12-07
- **Status:** Accepted (Yato, 2026-12-07)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0009 / 0010 (media and music; not in the repo yet, reconcile when imported), ADR 0012 (Free plan CPU), PRD CUS-08, AC-02, AC-11, `docs/runbook.md` §3e

## Context

Customers upload photos and background music (PRD CUS-08). Files live in R2, never in D1. The pilot runs on the Workers Free plan, guests open invitations mostly on phones (LCP target ≤ 2.5 s), and media must stay within quotas and per-customer isolation.

## Decision

- **Upload:** the browser uploads straight to R2 with a **presigned PUT URL** (5 minutes), signed in the Worker with `aws4fetch` (approved dependency; ~2 KB, built for Workers). Flow: *request* (role, ownership, quota → `pending` row + URL), *PUT* to R2, *confirm*.
- **The stored object is the truth.** A presigned URL cannot fix size or type (`content-type` and `content-length` are not signable), so *confirm* reads the object through the `MEDIA` binding: real size must equal the declared size and the first bytes must match the type (JPEG, WebP, MP3/ID3). Otherwise object and row are deleted. Uploads never confirmed are removed after 15 minutes, the next time that invitation requests an upload (no scheduled job). Quotas count pending uploads too.
- **Photos** are resized in the browser (longest side 2048 px) and encoded as WebP (JPEG where the browser cannot encode WebP).
- **Limits per invitation (pilot):** 40 photos ≤ 2 MB each, 1 MP3 ≤ 10 MB, 100 MB in total.
- **Music:** customers may upload their own MP3 after confirming they have the right to use it; the time is stored and the upload audited. Licensing remains the customer's responsibility.
- **Serving:** `GET /api/media/<key>` through the Worker, only for `ready` media, with the stored MIME type, `nosniff`, Range support, and `Cache-Control: public, max-age=31536000, immutable`. Keys are random 128-bit values and never reused.
- **Public page:** only ready media of the same invitation that the published snapshot references is resolved; a reference to another customer's media resolves to nothing.
- **Delete** is refused while the draft or the published snapshot references the file; the row goes first (with its audit entry), then the object.
- **Local development** uses the real dev bucket as a remote binding (`preview_bucket_name`, `remote: true`), because uploads land in R2, not in Miniflare. Tests stay fully local.

## Alternatives Considered

- **Upload through the Worker:** no dependency, no API token, no CORS, works offline; rejected by Yato in favour of direct uploads (no file bytes through the Worker).
- **`@aws-sdk/client-s3`:** familiar, but much larger bundle (cold-start CPU on the Free plan) and needs checksum settings for R2; only signing is needed.
- **Check availability on every media request (no shared cache):** more private, but slower and more Worker/D1 load per photo; rejected. Consequence accepted: whoever already has a media URL can still open it after the invitation is suspended or ended, until the file is deleted.

## Consequences

- `bun run dev` needs `wrangler login`, the dev bucket, its CORS rule and an R2 API token in `.dev.vars` (runbook §3e). Production needs the same for `temukala-media` plus secrets.
- An abandoned or oversized upload can sit in R2 for up to 15 minutes (or until the next upload request of that invitation) before it is removed.
- Two parallel upload requests can pass the quota check together (by one file); acceptable for the pilot.
