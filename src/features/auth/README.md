# auth

Sign-in, sessions, roles (admin, customer) and account links, built on Better Auth
(ADRs in `docs/decision/`: Better Auth; browser-side password hashing).

- **Passwords:** the browser derives a key with scrypt (`password-key.ts`); the server only
  stores `HMAC(PASSWORD_PEPPER, salt || key)` (`password-hash.ts`). Never send or store a raw
  password; the email is the salt, so it must match exactly.
- **Account links:** `createPasswordLink` makes single-use invite (72 h) or reset (1 h) links;
  a new link revokes older ones. The admin sends them manually. Not related to wedding
  invitation links.
- **Guards:** `src/server/auth-guard.ts` (`requireAdmin`, `requireCustomer`,
  `requireOwnership`). Every server function checks on its own; layout guards only redirect.
- **First admin:** `POST /api/setup/admin` with `ADMIN_SETUP_TOKEN` (see `docs/runbook.md`).
- Better Auth instance: `src/server/auth.ts`. Endpoints: `/api/auth/*`.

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
