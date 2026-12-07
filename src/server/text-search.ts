// Case-insensitive "contains" search for admin lists. User input is matched literally:
// `%`, `_` and `\` are escaped, so "%" never matches every row.
import { type AnyColumn, type SQL, sql } from 'drizzle-orm'

function containsPattern(search: string) {
  return `%${search.toLowerCase().replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

/** `column` contains `search`, ignoring case. */
export function containsText(column: AnyColumn, search: string): SQL {
  return sql`lower(${column}) like ${containsPattern(search)} escape '\\'`
}
