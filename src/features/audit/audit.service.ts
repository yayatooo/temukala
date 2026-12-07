// Records audit entries. Server-only; called from other features' services, never from UI.
import { and, desc, eq, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import { user } from '@/features/auth/auth.table'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from '@/server/db'
import { containsText } from '@/server/text-search'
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

export const AUDIT_PAGE_SIZE = 50

/**
 * Admin audit view: newest first, with readable actor and target names, 50 per page. Personal
 * data stays out of the log itself; names are looked up at read time.
 *
 * `search` finds every entry about a customer: by their name or email (as target, as actor,
 * or as owner of the target invitation) or by the invitation slug. `action` keeps one type.
 */
export async function listAuditEntries(input: {
  page: number
  search?: string
  action?: AuditAction
}) {
  const actorUser = alias(user, 'actor_user')
  const targetUser = alias(user, 'target_user')
  const invitationOwner = alias(user, 'invitation_owner')
  const search = input.search?.trim()
  const matchesSearch = search
    ? or(
        ...[actorUser, targetUser, invitationOwner].flatMap((person) => [
          containsText(person.name, search),
          containsText(person.email, search),
        ]),
        containsText(invitation.slug, search),
      )
    : undefined
  const rows = await getDb()
    .select({
      id: auditLog.id,
      createdAt: auditLog.createdAt,
      action: auditLog.action,
      actorType: auditLog.actorType,
      actorName: actorUser.name,
      targetType: auditLog.targetType,
      targetUserName: targetUser.name,
      targetInvitationSlug: invitation.slug,
      metadata: auditLog.metadata,
    })
    .from(auditLog)
    .leftJoin(actorUser, eq(actorUser.id, auditLog.actorUserId))
    .leftJoin(
      targetUser,
      and(eq(auditLog.targetType, 'user'), eq(targetUser.id, auditLog.targetId)),
    )
    .leftJoin(
      invitation,
      and(eq(auditLog.targetType, 'invitation'), eq(invitation.id, auditLog.targetId)),
    )
    .leftJoin(invitationOwner, eq(invitationOwner.id, invitation.ownerId))
    .where(and(matchesSearch, input.action ? eq(auditLog.action, input.action) : undefined))
    // UUIDv4 ids give no order; rowid breaks ties between entries in the same millisecond.
    .orderBy(desc(auditLog.createdAt), sql`${auditLog}.rowid desc`)
    .limit(AUDIT_PAGE_SIZE + 1)
    .offset((input.page - 1) * AUDIT_PAGE_SIZE)
  return {
    entries: rows
      .slice(0, AUDIT_PAGE_SIZE)
      .map(({ targetUserName, targetInvitationSlug, ...entry }) => ({
        ...entry,
        targetLabel: targetUserName ?? targetInvitationSlug,
      })),
    hasMore: rows.length > AUDIT_PAGE_SIZE,
  }
}
