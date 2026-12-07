# customers

Admin-side management of Free Pilot customers (M5, PRD ADM-01..03, ADM-07, AC-01). Every server function in `customers.fn.ts` starts with `requireAdmin`; `admin-fn-guard.test.ts` fails if one does not.

- **Onboarding** (`createCustomerWithInvitation`): checks theme, access date and slug, then classifies the email (`classifyOnboardingTarget`): `new` creates the account (Better Auth, role `customer`, no password); `resume` continues an *unfinished customer* (account without invitation, password or suspension) left by an earlier failed attempt; `taken` is refused with a specific message. The invitation (free pilot access, `activation_source = admin_free_pilot`), `invitation.created` and `customer.created` (`resumed`) are written in one batch; then a single-use activation link (72 h) is shown once. A failed insert removes only an account this request created (best effort; a leftover is resumed next time). Races end on UNIQUE constraints with a clear message (`getUniqueViolation` in `src/server/db-errors.ts`). ADR draft: onboarding resumes unfinished customers.
- **One invitation per customer:** unique index on `invitation.owner_id` (migration 0004).
- **Pilot access** lives on the invitation (`access_expires_at`, empty = no end). Admins enter the last day (inclusive, WIB); it is stored as the end of that day. Past dates are refused. The eligibility function hides the invitation once access ends.
- **Account status:** `invited` (no password yet), `active`, `suspended`. Suspending sets Better Auth's `banned`, deletes the customer's sessions and is audited in one batch; their invitations are hidden by the eligibility function. Admin accounts are never listed or managed here.
- **Access link** (`createAccessLink`): activation (72 h) before a password exists, reset (1 h) after; earlier links stop working; refused while suspended. The URL is shown once and never audited.
- **Email cannot be changed:** it salts the browser-side password key (ADR 0012). Only the name is editable.
- **Search** matches name, email or invitation slug (`%`, `_` literal); 100 newest rows, narrow with search.
- **Admin invitation actions** (in `invitations.service.ts`): `setInvitationSuspended`, `setInvitationAccess`, both audited.
- **UI:** `/admin` (overview), `/admin/customers` (+ `/new`, `/$customerId`), `/admin/audit`, `/admin/themes` (read-only). Data comes from route loaders; after an action the page reloads them with `router.invalidate()`.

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
