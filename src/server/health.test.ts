import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { getDb } from './db'
import { checkHealth } from './health'

describe('checkHealth', () => {
  it('runs SELECT 1 against the D1 binding through Drizzle', async () => {
    expect(await checkHealth(getDb(env.DB))).toEqual({ status: 'ok', db: 'ok' })
  })

  it('reports an error instead of throwing when D1 fails', async () => {
    const brokenD1 = {
      prepare() {
        throw new Error('D1 unavailable')
      },
    } as unknown as D1Database

    expect(await checkHealth(getDb(brokenD1))).toEqual({
      status: 'error',
      db: 'error',
      error: 'D1 unavailable',
    })
  })
})
