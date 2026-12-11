import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { getDb } from './db'
import { checkHealth } from './health'

describe('checkHealth', () => {
  it('runs SELECT 1 against the D1 binding through Drizzle', async () => {
    expect(await checkHealth(getDb(env.DB))).toEqual({ status: 'ok', db: 'ok' })
  })

  it('reports an error without the cause (public endpoint) instead of throwing', async () => {
    const brokenD1 = {
      prepare() {
        throw new Error('D1 unavailable')
      },
    } as unknown as D1Database

    const result = await checkHealth(getDb(brokenD1))
    expect(result).toEqual({ status: 'error', db: 'error' })
    expect(JSON.stringify(result)).not.toContain('D1 unavailable')
  })
})
