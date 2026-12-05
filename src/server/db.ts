import { drizzle } from 'drizzle-orm/d1'
import { env } from './env'
import * as schema from './schema'

/** Drizzle client over the D1 binding. Services call this directly (no repository layer). */
export function getDb(d1: D1Database = env.DB) {
  return drizzle(d1, { schema })
}

export type Db = ReturnType<typeof getDb>
