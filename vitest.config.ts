import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

// Tests run inside workerd with the bindings from wrangler.jsonc (local D1/R2 via Miniflare).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    cloudflareTest({ main: './test/worker.ts', wrangler: { configPath: './wrangler.jsonc' } }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
