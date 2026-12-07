# audit

Append-only log of critical changes (admin actions, publish/unpublish, suspension, account status). Other features record entries through this feature; UI never writes audit entries.

- **Write:** `recordAudit(entry)` after a change that cannot share a batch (e.g. Better Auth writes; if it throws, let the request fail). For your own Drizzle writes, put `auditInsert(entry)` in the same `db.batch([...])` so the change and its entry commit together.
- **Actions:** add new names to `AUDIT_ACTIONS` in `audit.schema.ts` (append-only), e.g. `invitation.published`.
- **Metadata:** non-secret context only. Keys that look like tokens, URLs/links, passwords, keys, emails, cookies or sessions are rejected. Never log personal data.
- **Append-only:** database triggers (migration `0002_audit_log_append_only`) block UPDATE and DELETE. A retention rule (D11, open) would need a new migration.
- **Reading:** `listAuditEntries` (admin only, via `audit.fn.ts`) at `/admin/audit`: newest first (`created_at`, then rowid), 50 per page. Optional `search` (name or email of the target customer, the actor or the target invitation's owner, or the invitation slug; case-insensitive, `%`/`_` literal via `containsText`) and `action` (one action type). Search, filter and page live in the URL. Actor and target names are looked up at read time, so the log itself holds ids only.
- **Audited so far:** `auth.first_admin.created` (system), `auth.password_link.created` (actor = admin or system; purpose and expiry only), `invitation.created` (system or admin), `invitation.published` and `invitation.unpublished` (actor = owner); M5 admin actions: `customer.created`, `customer.renamed`, `customer.suspended`, `customer.activated`, `invitation.suspended`, `invitation.activated`, `invitation.access_changed` (metadata: new end or null).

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
