# 0014: Media uploads with presigned R2 URLs, verified on confirm, served immutable

- **Date:** 2026-12-07
- **Status:** Accepted (Yato, 2026-12-07)
- **Supersedes:** None
- **Superseded by:** None
- **Amended:** 2026-12-14 (Yato, P13): PNG is also accepted, only for images with transparent pixels where the browser cannot encode WebP (Safari's JPEG fallback turned them black); same signature check on confirm.
- **Related:** ADR 0009 / 0010 (media and music; not in the repo yet, reconcile when imported), ADR 0012 (Free plan CPU), PRD CUS-08, AC-02, AC-11, `docs/runbook.md` §3e

## Context

Customers upload photos and background music (PRD CUS-08). Files live in R2, never in D1. The pilot runs on the Workers Free plan, guests open invitations mostly on phones (LCP target ≤ 2.5 s), and media must stay within quotas and per-customer isolation.

## Decision

- **Upload:** the browser uploads straight to R2 with a **presigned PUT URL** (5 minutes), signed in the Worker with `aws4fetch` (approved dependency; ~2 KB, built for Workers). Flow: *request* (role, ownership, quota → `pending` row + URL), *PUT* to R2, *confirm*.
- **Type and size are signed.** The URL signs `content-type` and `content-length` (aws4fetch `allHeaders`; it leaves them out by default), so R2 refuses an upload of another type or size.
- **The stored object is the truth, and it is pinned.** *Confirm* reads the object through the `MEDIA` binding: real size must equal the declared size and the first bytes must match the type (JPEG, WebP, MP3/ID3); otherwise object and row are deleted. Confirm stores the object's **etag**, and serving requires that exact etag: re-using the upload URL after confirming (within its 5 minutes) replaces the object in R2 but it is never served. Expired uploads cannot be confirmed; uploads never confirmed are removed after 15 minutes, the next time that invitation uploads or opens its media page (no scheduled job). Quotas count pending uploads too.
- **Photos** are resized in the browser (longest side 2048 px) and encoded as WebP (JPEG where the browser cannot encode WebP).
- **Limits per invitation (pilot):** 40 photos ≤ 2 MB each, 1 MP3 ≤ 10 MB, 100 MB in total.
- **Music:** customers may upload their own MP3 after confirming they have the right to use it; the time is stored and the upload audited. Licensing remains the customer's responsibility.
- **Bucket layout:** one folder per module, then per kind, then a random name: `media/images/<32 hex>.webp|jpg`, `media/audio/<32 hex>.mp3` (Yato). No customer names or ids in keys.
- **Serving:** `GET /api/media/images/<name>` / `/api/media/audio/<name>` through the Worker, only for `ready` media, with the stored MIME type, `nosniff`, Range support, and `Cache-Control: public, max-age=31536000, immutable`. Keys are random 128-bit values and never reused.
- **Public page:** only ready media of the same invitation that the published snapshot references is resolved; a reference to another customer's media resolves to nothing.
- **Delete** is refused while the draft or the published snapshot references the file; the row goes first (with its audit entry), then the object.
- **Local development** uses the real dev bucket as a remote binding (`preview_bucket_name`, `remote: true`), because uploads land in R2, not in Miniflare. Tests stay fully local.

## Alternatives Considered

- **Upload through the Worker:** no dependency, no API token, no CORS, works offline; rejected by Yato in favour of direct uploads (no file bytes through the Worker).
- **`@aws-sdk/client-s3`:** familiar, but much larger bundle (cold-start CPU on the Free plan) and needs checksum settings for R2; only signing is needed.
- **Check availability on every media request (no shared cache):** more private, but slower and more Worker/D1 load per photo; rejected. Consequence accepted: whoever already has a media URL can still open it after the invitation is suspended or ended, until the file is deleted.

## Consequences

- `bun run dev` needs `wrangler login`, the dev bucket, its CORS rule and an R2 API token in `.dev.vars` (runbook §3e). Production needs the same for `temukala-media` plus secrets.
- An abandoned upload (at most the declared, signed size) can stay in R2 until that customer next uploads or opens the media page. A replaced object behind a confirmed key stays in R2 (never served) until the media is deleted.
- Two parallel upload requests can pass the quota check together (by one file); acceptable for the pilot.
