import { sql } from 'drizzle-orm'
import { type Db, getDb } from './db'

export type HealthResult =
  | { status: 'ok'; db: 'ok' }
  | { status: 'error'; db: 'error'; error: string }

/** Proves the D1 binding and Drizzle client work by running `SELECT 1`. */
export async function checkHealth(db: Db = getDb()): Promise<HealthResult> {
  try {
    const row = await db.get<{ ok: number }>(sql`SELECT 1 AS ok`)
    if (row?.ok !== 1) {
      return { status: 'error', db: 'error', error: `unexpected result: ${JSON.stringify(row)}` }
    }
    return { status: 'ok', db: 'ok' }
  } catch (err) {
    return { status: 'error', db: 'error', error: err instanceof Error ? err.message : String(err) }
  }
}
