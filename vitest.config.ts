import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

// Tests run inside workerd with the bindings from wrangler.jsonc (local D1/R2 via Miniflare).
// Migrations are applied to each test's isolated D1 by test/apply-migrations.ts.
const migrations = await readD1Migrations('./migrations')

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    cloudflareTest({
      main: './test/worker.ts',
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        // Test-only values; never real secrets.
        bindings: {
          TEST_MIGRATIONS: migrations,
          BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-1234',
          BETTER_AUTH_URL: 'http://localhost:3000',
          PASSWORD_PEPPER: 'test-pepper-test-pepper-test-pepper-1234',
          ADMIN_SETUP_TOKEN: 'test-setup-token-test-setup-token-1234',
        },
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['./test/apply-migrations.ts'],
  },
})
