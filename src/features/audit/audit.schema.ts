import { z } from 'zod'
import { SEARCH_QUERY_MAX_LENGTH } from '@/shared/constants'

/** Every audited action. Add new actions here (append-only) when a module needs them. */
export const AUDIT_ACTIONS = {
  firstAdminCreated: 'auth.first_admin.created',
  passwordLinkCreated: 'auth.password_link.created',
  invitationCreated: 'invitation.created',
  invitationPublished: 'invitation.published',
  invitationUnpublished: 'invitation.unpublished',
  customerCreated: 'customer.created',
  customerRenamed: 'customer.renamed',
  customerSuspended: 'customer.suspended',
  customerActivated: 'customer.activated',
  invitationSuspended: 'invitation.suspended',
  invitationActivated: 'invitation.activated',
  invitationAccessChanged: 'invitation.access_changed',
  mediaUploaded: 'media.uploaded',
  mediaDeleted: 'media.deleted',
  invitationThemeChanged: 'invitation.theme_changed',
  invitationSlugChanged: 'invitation.slug_changed',
  invitationLinkExpiryChanged: 'invitation.link_expiry_changed',
  invitationDataDeleted: 'invitation.data_deleted',
} as const

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS]

export type AuditActor = { type: 'system' } | { type: 'user'; userId: string }

/** What an audit entry is about. Add types here (append-only) when a module needs them. */
export const AUDIT_TARGET_TYPES = ['user', 'invitation', 'media'] as const
export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number]

// Secrets and personal data never go into audit metadata: no tokens, link URLs, passwords,
// keys or emails. Checked on keys (by name) and on string values (by shape).
const FORBIDDEN_METADATA_KEY = /token|url|link|password|secret|key|email|cookie|session/i
const EMAIL_OR_URL = [/@/, /:\/\//]
const TOKEN_LIKE = /[A-Za-z0-9_-]{32,}/

/** Emails and URLs (e.g. invite/reset links) are never stored anywhere in an entry. */
const hasPersonalDataOrUrl = (value: string) => EMAIL_OR_URL.some((pattern) => pattern.test(value))

// Metadata values must also not look like tokens. Target ids are exempt from that check:
// record ids (e.g. Better Auth's 32-char ids) look token-like by design.
const isSafeValue = (value: unknown) =>
  typeof value !== 'string' || (!hasPersonalDataOrUrl(value) && !TOKEN_LIKE.test(value))

export const auditMetadataSchema = z
  .record(z.string(), z.union([z.string().max(200), z.number(), z.boolean(), z.null()]))
  .refine(
    (metadata) =>
      Object.entries(metadata).every(
        ([key, value]) => !FORBIDDEN_METADATA_KEY.test(key) && isSafeValue(value),
      ),
    { message: 'Audit metadata must not contain secrets or personal data' },
  )

/** Target ids are opaque record ids, never emails or other personal data. */
export const auditTargetSchema = z.object({
  type: z.enum(AUDIT_TARGET_TYPES),
  id: z
    .string()
    .min(1)
    .max(100)
    .refine((id) => !hasPersonalDataOrUrl(id), 'Audit target id must be a record id'),
})

export type AuditMetadata = z.infer<typeof auditMetadataSchema>

/** Admin audit view: page, free-text search and one action type. Bad values fall back. */
export const auditListSchema = z.object({
  page: z.number().int().min(1).max(10_000).catch(1),
  q: z.string().trim().max(SEARCH_QUERY_MAX_LENGTH).optional().catch(undefined),
  action: z.enum(AUDIT_ACTIONS).optional().catch(undefined),
})
