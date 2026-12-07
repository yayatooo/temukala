# guests

Guest list per invitation (M8): add, edit, search, group, archive/restore, permanent delete (archived only), new link; copy link and WhatsApp share.

## Personal links (Yato, 2026-12-07)

- Link: `/<wedding slug>/<name>-<public id>`, e.g. `/anin-adit/budi-santoso-k7fq2xp9m3` (`buildGuestKey`).
- Only the 10-character `public_id` identifies the guest (`parseGuestKey`); the name part is decoration. Duplicate names are fine, and renaming a guest keeps the link.
- `public_id` is random (50 bits) and unique per invitation. "Buat tautan baru" replaces it, so the old link stops personalizing.
- The public page looks the guest up only after the eligibility function allowed the invitation, and only among that invitation's active guests (`findGuestForPublicLink`). Unknown, archived, replaced, or other invitations' keys show the general invitation; nothing tells whether a guest exists.
- The name is never put in page metadata (brand §08). RSVP authorization is M9.

## Rules

- Every query is scoped to the signed-in customer's own invitation (`not_found` otherwise).
- At most 1,000 guests per invitation, archived ones included (quota guard; count-then-insert may pass it by one under concurrency).
- No phone numbers are stored: WhatsApp opens with the message and the customer picks the contact.
- Guest changes are not audited: guest names are personal data kept out of logs.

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
