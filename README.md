# Temukala

Self-service digital wedding invitation platform (Free Pilot).
TanStack Start on Cloudflare Workers, D1 + Drizzle, R2, Tailwind + shadcn/ui.

- Product: [docs/prd/temukala-prd-v0.2.md](docs/prd/temukala-prd-v0.2.md)
- Operations: [docs/runbook.md](docs/runbook.md)

## Requirements

Node LTS (>= 24) and Bun. Bun is used only to install and run scripts; Vite, Wrangler
and Vitest run on Node. Do not use `bun --bun` or `bun test`.

## Commands

| Command | What it does |
|---|---|
| `bun install` | Install dependencies (`bun.lock` is the only lockfile) |
| `bun run dev` | Dev server on http://localhost:3000 (local D1/R2 via Miniflare) |
| `bun run build` | Production build |
| `bun run preview` | Preview the production build in workerd |
| `bun run typecheck` | Generate route tree + binding types, then `tsc --noEmit` |
| `bun run lint` | `biome check .` |
| `bun run format` | `biome format --write .` |
| `bun run test` | Vitest in the Cloudflare Workers runtime |
| `bun run db:generate` | drizzle-kit: generate SQL migrations into `migrations/` |
| `bun run db:migrate:local` | Apply migrations to local D1 |

Health check: `GET /api/health` runs `SELECT 1` on D1.
