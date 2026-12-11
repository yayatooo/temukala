// Account access rules: invite/reset links and first-admin bootstrap. Server-only.
import { timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { AUDIT_ACTIONS, type AuditActor } from '@/features/audit/audit.schema'
import { recordAudit } from '@/features/audit/audit.service'
import { auth, ROLES } from '@/server/auth'
import { getDb } from '@/server/db'
import { env } from '@/server/env'
import { user, verification } from './auth.table'

const ONE_HOUR_MS = 60 * 60 * 1000

/** Account links (unrelated to wedding invitation links): invite 72 h, reset 1 h. */
export const PASSWORD_LINK_TTL_MS = {
  invite: 72 * ONE_HOUR_MS,
  reset: ONE_HOUR_MS,
} as const

export type PasswordLinkPurpose = keyof typeof PASSWORD_LINK_TTL_MS

/**
 * Creates a single-use link that lets the user set their password. The admin sends it
 * manually (no email in the pilot). A new link revokes the user's previous links.
 * Uses Better Auth's reset-password token, so `/reset-password` consumes it.
 */
export async function createPasswordLink(input: {
  userId: string
  purpose: PasswordLinkPurpose
  /** Who created the link (audited). */
  actor: AuditActor
  now?: Date
}): Promise<{ url: string; expiresAt: Date }> {
  const now = input.now ?? new Date()
  const expiresAt = new Date(now.getTime() + PASSWORD_LINK_TTL_MS[input.purpose])
  const token = randomToken()

  const ctx = await auth.$context
  await revokePasswordLinks(input.userId)
  await ctx.internalAdapter.createVerificationValue({
    identifier: `reset-password:${token}`,
    value: input.userId,
    expiresAt,
  })
  // Written after Better Auth's insert (cannot share a batch). If it fails, the request fails
  // and the admin retries; the retry revokes this link.
  await recordAudit({
    actor: input.actor,
    action: AUDIT_ACTIONS.passwordLinkCreated,
    target: { type: 'user', id: input.userId },
    metadata: { purpose: input.purpose, expiresAt: expiresAt.toISOString() },
  })

  return { url: `${env.BETTER_AUTH_URL}/invite/${token}`, expiresAt }
}

/**
 * Deletes every unused invite/reset link of a user (a statement, so callers can batch it).
 * Reset tokens store the user id as their value. Assumes no other verification type stores a
 * user id as its value (true today: only reset-password is enabled). Re-check before enabling
 * plugins such as delete-account or change-email; the identifiers are hashed, so rows cannot
 * be filtered by prefix.
 */
export function revokePasswordLinks(userId: string) {
  return getDb().delete(verification).where(eq(verification.value, userId))
}

/**
 * Returns the email of the account a still-valid password link belongs to, or null.
 * The set-password page shows it (read-only) because the email is the salt of the
 * browser-side key: a mistyped email would make the password unusable.
 */
export async function findPasswordLinkEmail(
  token: string,
  now = new Date(),
): Promise<string | null> {
  const ctx = await auth.$context
  const link = await ctx.internalAdapter.findVerificationValue(`reset-password:${token}`)
  if (!link || link.expiresAt < now) return null
  const owner = await ctx.internalAdapter.findUserById(link.value)
  return owner?.email ?? null
}

const MIN_SETUP_TOKEN_LENGTH = 32

/**
 * Checks `Authorization: Bearer <ADMIN_SETUP_TOKEN>` for the first-admin endpoint.
 * Disabled (always false) when the secret is missing or too short.
 */
export function isAuthorizedSetupRequest(headers: Headers, setupToken: string | undefined) {
  if (!setupToken || setupToken.length < MIN_SETUP_TOKEN_LENGTH) return false
  const provided = headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const a = new TextEncoder().encode(provided)
  const b = new TextEncoder().encode(setupToken)
  return a.byteLength === b.byteLength && timingSafeEqual(a, b)
}

export class FirstAdminExistsError extends Error {}

/** Creates the first admin (no password yet) and returns their invite link. Refuses once any admin exists. */
export async function bootstrapFirstAdmin(input: { email: string; name: string }) {
  const [existingAdmin] = await getDb()
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, ROLES.admin))
    .limit(1)
  if (existingAdmin) throw new FirstAdminExistsError('An admin already exists')

  // Server-side call without request headers: trusted, so the caller must authorize first.
  const created = await auth.api.createUser({
    body: { email: input.email, name: input.name, role: ROLES.admin },
  })
  const system: AuditActor = { type: 'system' }
  await recordAudit({
    actor: system,
    action: AUDIT_ACTIONS.firstAdminCreated,
    target: { type: 'user', id: created.user.id },
  })
  return createPasswordLink({ userId: created.user.id, purpose: 'invite', actor: system })
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
