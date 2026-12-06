// Drizzle schema barrel. APPEND-ONLY: each feature adds one line re-exporting its
// `<feature>.table.ts`. Relative paths on purpose: drizzle-kit reads this file directly.

export * from '../features/audit/audit.table'
export * from '../features/auth/auth.table'
