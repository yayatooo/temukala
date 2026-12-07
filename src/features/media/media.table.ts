import { sql } from 'drizzle-orm'
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { invitation } from '@/features/invitations/invitations.table'

// One uploaded file in R2 (binaries never go into D1). A row starts `pending` when an upload
// URL is handed out and becomes `ready` only after the server checked the stored object
// (real size and magic bytes). Only `ready` media can be used or served.
export const media = sqliteTable(
  'media',
  {
    id: text('id').primaryKey(),
    invitationId: text('invitation_id')
      .notNull()
      .references(() => invitation.id, { onDelete: 'restrict' }),
    /** R2 object key `media/<images|audio>/<random>.<ext>`; unguessable, never personal data. */
    key: text('key').notNull().unique(),
    kind: text('kind', { enum: ['image', 'audio'] }).notNull(),
    mime: text('mime').notNull(),
    /** Bytes, as declared at request time and verified against R2 on confirm. */
    size: integer('size').notNull(),
    /** Images only: pixel size after the browser resized it (for layout, not trusted for security). */
    width: integer('width'),
    height: integer('height'),
    status: text('status', { enum: ['pending', 'ready'] })
      .notNull()
      .default('pending'),
    /**
     * R2 etag of the object that passed the checks. Only that exact object is served: a later
     * PUT to the same key (e.g. reusing the upload URL) never is.
     */
    etag: text('etag'),
    /** Audio only: when the customer confirmed they may use this music. */
    rightsConfirmedAt: integer('rights_confirmed_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    readyAt: integer('ready_at', { mode: 'timestamp_ms' }),
  },
  (table) => [index('media_invitation_idx').on(table.invitationId, table.status)],
)

export type Media = typeof media.$inferSelect
