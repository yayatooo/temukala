import { sql } from 'drizzle-orm'
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { guest } from '@/features/guests/guests.table'
import { invitation } from '@/features/invitations/invitations.table'

// A guest's RSVP (M9). One row per guest: answering again updates it (upsert on guest_id),
// so retries never count twice (AC-07). Only possible from the guest's personal link.
export const rsvp = sqliteTable(
  'rsvp',
  {
    id: text('id').primaryKey(),
    /** Same as the guest's invitation; kept here for per-invitation counts. */
    invitationId: text('invitation_id')
      .notNull()
      .references(() => invitation.id, { onDelete: 'restrict' }),
    /** RESTRICT: a guest who answered cannot be deleted (keeps the RSVP history, CUS-05). */
    guestId: text('guest_id')
      .notNull()
      .references(() => guest.id, { onDelete: 'restrict' }),
    attending: integer('attending', { mode: 'boolean' }).notNull(),
    /** People coming, the guest included; 0 when not attending. */
    attendees: integer('attendees').notNull(),
    /** First answer. */
    respondedAt: integer('responded_at', { mode: 'timestamp_ms' }).notNull(),
    /** Latest change of the answer. */
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    uniqueIndex('rsvp_guest_unique').on(table.guestId),
    index('rsvp_invitation_idx').on(table.invitationId),
    check(
      'rsvp_attendees_match_answer',
      sql`(${table.attending} = 1 AND ${table.attendees} BETWEEN 1 AND 10) OR (${table.attending} = 0 AND ${table.attendees} = 0)`,
    ),
  ],
)

export type Rsvp = typeof rsvp.$inferSelect
