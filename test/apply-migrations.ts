import { applyD1Migrations } from 'cloudflare:test'
import { env } from 'cloudflare:workers'

// Runs before each test file: bring its isolated D1 up to the latest migration.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
