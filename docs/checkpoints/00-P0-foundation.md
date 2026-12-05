# 00 · P0 — Foundation

- **Status:** ✅ Done (2026-12-05)
- **Lane:** — · **Depends on:** —

## Tasks
- [x] Scaffold TanStack Start on Cloudflare Workers (C3), Bun as script runner
- [x] Tooling: Biome (+ UI → server import restriction), Vitest Workers pool, drizzle-kit, wrangler (D1 `DB`, R2 `MEDIA`, placeholder IDs)
- [x] Folder skeleton (features, themes, server, shared), `/api/health` (`SELECT 1` on D1) + test
- [x] `AGENTS.md`, 8 skills in `.agents/skills`, PR template, runbook
- [x] Public-repo hygiene (`.gitignore`)

## Notes
- Deviations: `@cloudflare/vitest-plugin` (renamed package), `@tanstack/router-cli` so `typecheck` generates the route tree.
- Not done: ADR 0001–0010 and `folder-architecture.md` are still not in the repo.
- No independent review or PR (direct commits on `main` during bootstrap).

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-05 | Scaffold → tooling → skeleton → AGENTS.md → skills → verification | `8598de5`…`f11b26a` |
| 2026-12-05 | Harden `.gitignore` for public repo | `1dcbbaa` |
| 2026-12-05 | Phase plan + brand kit added as context | `9885a6f` |
