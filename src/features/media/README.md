# media

Customer media on R2 (binding MEDIA): upload, preview, replace, delete, pilot limits, and content references. Media mutations must be authorized server-side; binaries never go into D1.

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
