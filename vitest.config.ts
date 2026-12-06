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
    // Auth tests run real scrypt with production parameters, which is ~10x slower in workerd
    // than in Node (~0.7 s per derivation). Normal runs stay far below this budget; it covers
    // CPU contention (parallel CI jobs, stress runs). Assertions are unchanged: this is not a
    // retry and does not hide a failing test.
    testTimeout: 15_000,
    setupFiles: ['./test/apply-migrations.ts'],
  },
})
