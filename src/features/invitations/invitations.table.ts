import { sql } from 'drizzle-orm'
import { check, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { user } from '@/features/auth/auth.table'
import type { InvitationContent } from '@/features/content/content.schema'

// One wedding invitation. Guests only ever see the published snapshot (`published_*`);
// the editor works on `draft_content`. Availability is decided by the single eligibility
// function in invitations.service.ts (ADR: public invitation availability).
export const invitation = sqliteTable(
  'invitation',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    /** Unique public path segment (ADR: wedding slug policy). Fixed after the first publish. */
    slug: text('slug').notNull().unique(),
    themeId: text('theme_id').notNull(),
    status: text('status', { enum: ['draft', 'published'] })
      .notNull()
      .default('draft'),
    draftContent: text('draft_content', { mode: 'json' }).$type<InvitationContent>().notNull(),
    /**
     * Bumped on every draft save. A save carries the revision it started from and is refused
     * when another device saved in between, so nothing is overwritten silently (M7).
     */
    draftRevision: integer('draft_revision').notNull().default(0),
    publishedContent: text('published_content', { mode: 'json' }).$type<InvitationContent>(),
    publishedThemeId: text('published_theme_id'),
    publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
    /**
     * The customer's message for sharing guest links (M8a), with placeholders. Null means the
     * default template. See src/features/guests/share-message.ts.
     */
    shareMessage: text('share_message'),
    /** Couple's choice: link expires 2–7 days after the last event (default 7). */
    linkExpiryDays: integer('link_expiry_days').notNull().default(7),
    suspendedAt: integer('suspended_at', { mode: 'timestamp_ms' }),
    /** Pilot access, set by the admin (M5). Empty `access_expires_at` = no end. */
    activatedAt: integer('activated_at', { mode: 'timestamp_ms' }),
    accessExpiresAt: integer('access_expires_at', { mode: 'timestamp_ms' }),
    activationSource: text('activation_source'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    // Free Pilot: one invitation per customer (M5). Also serves owner lookups.
    uniqueIndex('invitation_owner_unique').on(table.ownerId),
    // The 2–7 day window is a business rule (Yato, 2026-12-06); the database enforces it too.
    check('invitation_link_expiry_days_range', sql`${table.linkExpiryDays} BETWEEN 2 AND 7`),
  ],
)

export type Invitation = typeof invitation.$inferSelect
