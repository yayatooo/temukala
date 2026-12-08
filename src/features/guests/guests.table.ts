import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { invitation } from '@/features/invitations/invitations.table'

// One guest on a customer's list (M8). The personal link is `/<wedding slug>/<name>-<public id>`:
// only `public_id` identifies the guest, the name part is decoration (Yato, 2026-12-07).
export const guest = sqliteTable(
  'guest',
  {
    id: text('id').primaryKey(),
    invitationId: text('invitation_id')
      .notNull()
      .references(() => invitation.id, { onDelete: 'restrict' }),
    /** Shown on the invitation cover ("Kepada Yth. …"). Duplicates are allowed. */
    name: text('name').notNull(),
    /** Free text chosen by the customer (e.g. "Keluarga"); null when none. */
    groupName: text('group_name'),
    /** How many people (the guest included) may be confirmed in the RSVP (M9): 1–10. */
    maxAttendees: integer('max_attendees').notNull().default(2),
    /** Random, unguessable key of the personal link. A new one invalidates the old link. */
    publicId: text('public_id').notNull(),
    /** Archived guests are hidden from the active list and their link no longer personalizes. */
    archivedAt: integer('archived_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    // Lookups are always "this invitation's guest with this key"; also serves list queries.
    uniqueIndex('guest_invitation_public_id_unique').on(table.invitationId, table.publicId),
  ],
)

export type Guest = typeof guest.$inferSelect
