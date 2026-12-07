// Reading database constraint errors. Drizzle (and Better Auth) wrap D1 errors, so the
// SQLite message can sit anywhere in the `cause` chain.

/** UNIQUE constraints the app reacts to, as SQLite names them (`table.column`). */
const KNOWN_UNIQUE_COLUMNS = ['invitation.owner_id', 'invitation.slug', 'user.email'] as const
export type UniqueViolation = (typeof KNOWN_UNIQUE_COLUMNS)[number]

const UNIQUE_FAILED = /UNIQUE constraint failed: ([a-z_]+\.[a-z_]+)/

/** Which known UNIQUE constraint `error` violated, or null. */
export function getUniqueViolation(error: unknown): UniqueViolation | null {
  let current: unknown = error
  // Bounded walk: cause chains are short, and a cycle must not loop forever.
  for (let depth = 0; depth < 5 && current instanceof Error; depth++) {
    const column = UNIQUE_FAILED.exec(current.message)?.[1]
    const known = KNOWN_UNIQUE_COLUMNS.find((candidate) => candidate === column)
    if (known) return known
    current = current.cause
  }
  return null
}
