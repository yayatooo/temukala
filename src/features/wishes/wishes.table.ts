import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { guest } from '@/features/guests/guests.table'
import { invitation } from '@/features/invitations/invitations.table'

// A wish (ucapan & doa) shown to every guest (M10). From a personal link it belongs to that
// guest (one per guest, updated on resend); from the general link guest_id is null and every
// send is a new row. Visible at once; the customer can hide it.
export const wish = sqliteTable(
  'wish',
  {
    id: text('id').primaryKey(),
    invitationId: text('invitation_id')
      .notNull()
      .references(() => invitation.id, { onDelete: 'restrict' }),
    /** Null on the general link. RESTRICT: a guest with a wish cannot be deleted. */
    guestId: text('guest_id').references(() => guest.id, { onDelete: 'restrict' }),
    /** From the guest list on personal links; typed on the general link. */
    name: text('name').notNull(),
    message: text('message').notNull(),
    /** Set by the customer; hidden wishes are never public. */
    hiddenAt: integer('hidden_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    // SQLite allows many NULLs in a UNIQUE index: only personal-link wishes are one per guest.
    uniqueIndex('wish_guest_unique').on(table.guestId),
    // The public list and the customer page read an invitation's wishes newest first.
    index('wish_invitation_created_idx').on(table.invitationId, table.createdAt),
  ],
)

export type Wish = typeof wish.$inferSelect
