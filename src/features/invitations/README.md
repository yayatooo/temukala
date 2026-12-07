# invitations

Wedding invitation records: owner, wedding slug, theme, draft content and the published snapshot guests see, link expiry, suspension and pilot access. Owns the **single public eligibility function**; every public invitation read goes through it (PRD 7.3, 9).

- **Status** is only `draft` or `published`. "Suspended", "access ended" and "link ended" are not statuses: `getPublicAvailability` derives them on every request from `suspended_at`, the owner's ban, `access_expires_at` (empty = no end) and the link expiry. No scheduled jobs.
- **Public read:** `getPublicInvitationBySlug(slug, now)` → `available` (theme + published snapshot) / `ended` / `unavailable`. Draft, unknown slug, suspended, banned owner and ended access answer identically, so nobody can probe which invitations exist. Never add another "is it public?" check elsewhere.
- **Link expiry:** end of the day `link_expiry_days` (2–7, default 7; enforced in the service and by a DB CHECK) after the last event's date, in that event's time zone (`getLinkExpiresAt` in `features/content/event-time.ts`).
- **Publish** (`publishInvitation`): owner only (ownership in the query), not suspended, access active, theme registered, draft passes `publishableContentSchema`. Copies the draft into `published_content` + `published_theme_id` and writes `invitation.published` in the same `db.batch`. Later draft edits stay private until the next publish.
- **Unpublish:** back to `draft`; the snapshot is kept but unavailable; republish overwrites it. Audited (`invitation.unpublished`).
- **Slugs** (`invitations.schema.ts`): `normalizeSlug`, `slugSchema` (3–60 chars, `a-z0-9` and single hyphens, not in `RESERVED_SLUGS`), unique index. `createInvitation` suggests one from the nicknames (`anin-adit`, then `anin-adit-2`). A slug is fixed after the first publish (enforced when slug editing arrives in M7).
- **Create:** `createInvitation` (for admin onboarding, M5) validates theme, slug and expiry and writes `invitation.created`.
- **Route:** `src/routes/$weddingSlug.tsx` renders the theme from the snapshot (media empty until M6), sends `Cache-Control: no-store` and `robots: noindex`, OG = couple names + date only.
- **Dev seed:** `dev-seed.ts` creates one sample per public state (runbook §3d).
- **Decisions:** ADR drafts *public invitation availability* and *wedding slug policy* (provisional until ADR 0002/0005 are imported).
- **Customer editor (M7):** `getEditorState`, `saveDraft` (revision check → `draft_conflict`; media must be the invitation's own ready media of the right kind → `media_invalid`), `changeTheme` (content untouched), `changeSlug` (before the first publish), `setLinkExpiryDays`, `getDraftPreview`. All find the invitation through the signed-in owner. UI: `components/editor/*` (one TanStack Form split with `withForm`, debounced autosave via `useMutation`), `/dashboard`, `/dashboard/editor`, `/preview`.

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
