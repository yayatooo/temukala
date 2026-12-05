import { defineConfig } from 'drizzle-kit'

// Generate-only config: drizzle-kit writes SQL to migrations/, and
// `wrangler d1 migrations apply` applies it (see docs/runbook.md).
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/server/schema.ts',
  out: './migrations',
})
