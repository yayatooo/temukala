import { sql } from 'drizzle-orm'
import { type Db, getDb } from './db'

export type HealthResult = { status: 'ok'; db: 'ok' } | { status: 'error'; db: 'error' }

/**
 * Proves the D1 binding and Drizzle client work by running `SELECT 1`. The endpoint is public,
 * so the cause of a failure goes to the Worker logs only, never into the response.
 */
export async function checkHealth(db: Db = getDb()): Promise<HealthResult> {
  try {
    const row = await db.get<{ ok: number }>(sql`SELECT 1 AS ok`)
    if (row?.ok !== 1) {
      console.error('health: unexpected result', row)
      return { status: 'error', db: 'error' }
    }
    return { status: 'ok', db: 'ok' }
  } catch (err) {
    console.error('health: database check failed', err)
    return { status: 'error', db: 'error' }
  }
}
