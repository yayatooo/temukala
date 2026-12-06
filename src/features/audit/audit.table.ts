import { sql } from 'drizzle-orm'
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Append-only log of critical changes. UPDATE and DELETE are blocked by database triggers
// (migration 0002). No foreign keys: entries must survive deletion of the actor or target.
export const auditLog = sqliteTable(
  'audit_log',
  {
    id: text('id').primaryKey(),
    /** 'user' when a signed-in user acted, 'system' for setup/automation. */
    actorType: text('actor_type', { enum: ['user', 'system'] }).notNull(),
    actorUserId: text('actor_user_id'),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    /** Non-secret context only (see audit.schema.ts). */
    metadata: text('metadata', { mode: 'json' }).$type<
      Record<string, string | number | boolean | null>
    >(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
  },
  (table) => [
    index('audit_log_created_at_idx').on(table.createdAt),
    index('audit_log_target_idx').on(table.targetType, table.targetId),
    index('audit_log_actor_idx').on(table.actorUserId),
  ],
)
