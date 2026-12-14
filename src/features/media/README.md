# media

Customer photos and background music on R2 (binding `MEDIA`); binaries never go into D1. ADR 0014 (media uploads with presigned R2 URLs).

- **Upload (3 steps):** `requestUpload` (customer's own invitation, quota incl. pending, `pending` row, presigned PUT URL valid 5 min via `aws4fetch`, signing content-type and content-length) → browser PUTs to R2 → `confirmUpload` reads the object through the binding: real size = declared size and magic bytes match (JPEG, WebP, PNG, MP3), else object + row are deleted; the object's etag is pinned and only that exact object is served. Expired uploads cannot be confirmed; unconfirmed uploads older than 15 min are removed when that invitation uploads or lists its media.
- **Browser side** (`components/prepare-image.ts`, `upload-media.ts`): photos resized to ≤ 2048 px, WebP; where the browser cannot encode WebP (Safari), PNG for images with transparent pixels (shrunk to fit 2 MB), JPEG otherwise (P13); MP3 needs the rights checkbox.
- **Limits** (`MEDIA_LIMITS` in `media.schema.ts`): 40 photos ≤ 2 MB, 1 MP3 ≤ 10 MB, 100 MB total per invitation.
- **Ownership:** every query is scoped to the customer's invitation; another customer's media is `not_found`.
- **Delete:** refused while the draft or published snapshot references the file (`getReferencedMediaIds` in `features/content`).
- **Public page:** `resolveInvitationMedia` returns only ready media of that invitation referenced by the content.
- **Bucket layout:** `media/images/<random>.webp|jpg|png`, `media/audio/<random>.mp3` (folder per module, then kind).
- **Serving:** `GET /api/media/images/<name>` or `/api/media/audio/<name>` (`serveMedia`): ready media only, stored MIME, `nosniff`, Range, immutable cache.
- **UI:** `/dashboard/media` (library: upload, preview, delete). Choosing photos for cover/couple/gallery happens in the editor (M7).
- **Setup:** dev bucket, CORS, API token and `wrangler login`: `docs/runbook.md` §3e.

## File anatomy

Create files only when needed. Use `<feature>` as the file prefix.

| File                   | Purpose                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `<feature>.table.ts`   | Drizzle table definitions. Re-export from `src/server/schema.ts` (append-only).                |
| `<feature>.schema.ts`  | Zod schemas and inferred types shared by client and server.                                    |
| `<feature>.fn.ts`      | Server functions: Zod parse, role + ownership check, then call the service. No business logic. |
| `<feature>.service.ts` | Business rules. Uses Drizzle directly (no repository layer). Server-only.                      |
| `<feature>.queries.ts` | TanStack Query options/keys that call the `*.fn.ts` functions.                                 |
| `components/`          | Feature UI. Must not import `src/server/**` or `*.service.ts` (Biome enforces this).           |
| `*.test.ts`            | Colocated tests (Vitest, Workers runtime).                                                     |

Cross-feature imports only via `*.fn.ts`, `*.schema.ts`, or service functions explicitly exported for that purpose.
