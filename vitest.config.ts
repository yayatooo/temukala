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
      // Tests never touch Cloudflare: R2 (MEDIA) stays a local Miniflare bucket.
      remoteBindings: false,
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        // Test-only values; never real secrets.
        bindings: {
          TEST_MIGRATIONS: migrations,
          BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-1234',
          BETTER_AUTH_URL: 'http://localhost:3000',
          PASSWORD_PEPPER: 'test-pepper-test-pepper-test-pepper-1234',
          ADMIN_SETUP_TOKEN: 'test-setup-token-test-setup-token-1234',
          R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
          R2_ACCESS_KEY_ID: 'test-access-key-id',
          R2_SECRET_ACCESS_KEY: 'test-secret-access-key',
          R2_BUCKET_NAME: 'temukala-media-test',
        },
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['./test/apply-migrations.ts'],
  },
})
