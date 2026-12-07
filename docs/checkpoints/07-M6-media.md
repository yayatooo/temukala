# 07 · M6 — Media

- **Status:** ✅ Done (Yato UAT passed 2026-12-07)
- **Lane:** A · **Depends on:** M5

## Tasks
- [x] Table `media` (migration 0005); image upload (client resize → WebP, JPEG fallback), MP3 ≤ 10 MB with rights confirmation; `/api/media/*` immutable cache (under `/api` so the Biome layering rule holds); reference-checked delete
- [x] Presigned R2 upload URLs (aws4fetch, approved), verified on confirm (real size + magic bytes); stale pending cleanup
- [x] Public page renders photos and music from the published snapshot
- [x] Customer page `/dashboard/media`
- [x] Tests: MIME/size/quota rejection (magic bytes), tenant isolation (see, confirm, delete, resolve), referenced media cannot be deleted (draft and published), serving (ready only, immutable, Range)
- [x] Yato: dev bucket + CORS + API token + `wrangler login` (runbook §3e), then UAT
- [x] UAT (Yato reported the whole checklist as passing) incl. evidence that R2 enforces the signed headers: take a fresh upload URL (browser devtools, network tab of a photo upload, before it finishes) and `curl -X PUT` to it (a) with a body of another size, (b) with another `Content-Type`; both must answer 403

## Decisions (Yato, 2026-12-07)
1. Upload: presigned URL straight to R2 (with `aws4fetch`).
2. Serving: random keys + public immutable cache.
3. Limits: 40 photos ≤ 2 MB, 1 MP3 ≤ 10 MB, 100 MB per invitation.
4. Music: customer MP3 with a rights confirmation.

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent (Codex) · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-07 | Implemented (deps, config, table, service, fns, route, UI, docs) | d7011cd, 8d3d973, 95b8097 |
| 2026-12-07 | Security review: upload-URL reuse closed (signed type/size, etag pinning, expired confirms refused); range parsing in our code (416 with `bytes */size`); UI review fixes | ac6b794 + follow-up |
| 2026-12-07 | UAT: three .dev.vars mistakes (renamed/missing R2 vars, endpoint URL as account id) and a GET-only CORS rule showed up as browser errors → added `readR2SigningConfig` (clear server error). Bucket layout changed to `media/images/`, `media/audio/` (Yato). Yato UAT passed; merged to main | 3419abf, ff9a6a5, (merge) |
