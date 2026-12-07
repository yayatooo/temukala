// Reading database constraint errors. Drizzle (and Better Auth) wrap D1 errors, so the
// SQLite message can sit anywhere in the `cause` chain.

/** UNIQUE constraints the app reacts to, as SQLite names them (`table.column`). */
const KNOWN_UNIQUE_COLUMNS = ['invitation.owner_id', 'invitation.slug', 'user.email'] as const
export type UniqueViolation = (typeof KNOWN_UNIQUE_COLUMNS)[number]

const UNIQUE_FAILED = /UNIQUE constraint failed: ([a-z_]+\.[a-z_]+)/

/** The error messages in `error` and its causes (bounded: a cycle must not loop forever). */
function messagesOf(error: unknown) {
  const messages: string[] = []
  let current: unknown = error
  for (let depth = 0; depth < 5 && current instanceof Error; depth++) {
    messages.push(current.message)
    current = current.cause
  }
  return messages
}

/** Which known UNIQUE constraint `error` violated, or null. */
export function getUniqueViolation(error: unknown): UniqueViolation | null {
  for (const message of messagesOf(error)) {
    const column = UNIQUE_FAILED.exec(message)?.[1]
    const known = KNOWN_UNIQUE_COLUMNS.find((candidate) => candidate === column)
    if (known) return known
  }
  return null
}

/** True when a row referenced a missing one (e.g. an owner deleted meanwhile). */
export function isForeignKeyViolation(error: unknown) {
  return messagesOf(error).some((message) => message.includes('FOREIGN KEY constraint failed'))
}
