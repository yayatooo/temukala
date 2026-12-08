// Drizzle schema barrel. Add-only: each feature adds one line re-exporting its
// `<feature>.table.ts`; never edit or remove lines (Biome keeps them sorted).
// Relative paths on purpose: drizzle-kit reads this file directly.

export * from '../features/audit/audit.table'
export * from '../features/auth/auth.table'
export * from '../features/guests/guests.table'
export * from '../features/invitations/invitations.table'
export * from '../features/media/media.table'
export * from '../features/rsvp/rsvp.table'
export * from '../features/wishes/wishes.table'
