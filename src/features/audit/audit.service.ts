// Records audit entries. Server-only; called from other features' services, never from UI.
import { getDb } from '@/server/db'
import type { AuditAction, AuditActor, AuditMetadata, AuditTargetType } from './audit.schema'
import { auditMetadataSchema, auditTargetSchema } from './audit.schema'
import { auditLog } from './audit.table'

export type AuditEntry = {
  actor: AuditActor
  action: AuditAction
  target: { type: AuditTargetType; id: string }
  metadata?: AuditMetadata
}

/**
 * Builds the insert for an audit entry without running it, so a service can put it in the
 * same `db.batch([...])` as the change it records (D1 batches are atomic).
 */
export function auditInsert(entry: AuditEntry) {
  const target = auditTargetSchema.parse(entry.target)
  const metadata = entry.metadata ? auditMetadataSchema.parse(entry.metadata) : null
  return getDb()
    .insert(auditLog)
    .values({
      id: crypto.randomUUID(),
      actorType: entry.actor.type,
      actorUserId: entry.actor.type === 'user' ? entry.actor.userId : null,
      action: entry.action,
      targetType: target.type,
      targetId: target.id,
      metadata,
    })
}

/**
 * Writes an audit entry on its own. Use after changes that cannot share a batch (e.g. writes
 * done by Better Auth). If it throws, let the request fail: no change goes unaudited silently.
 */
export async function recordAudit(entry: AuditEntry) {
  await auditInsert(entry)
}
