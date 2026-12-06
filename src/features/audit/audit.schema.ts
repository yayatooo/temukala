import { z } from 'zod'

/** Every audited action. Add new actions here (append-only) when a module needs them. */
export const AUDIT_ACTIONS = {
  firstAdminCreated: 'auth.first_admin.created',
  passwordLinkCreated: 'auth.password_link.created',
} as const

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS]

export type AuditActor = { type: 'system' } | { type: 'user'; userId: string }

// Secrets and personal data never go into audit metadata: no tokens, link URLs, passwords,
// keys or emails. Matched case-insensitively against metadata keys.
const FORBIDDEN_METADATA_KEY = /token|url|link|password|secret|key|email|cookie|session/i

export const auditMetadataSchema = z
  .record(z.string(), z.union([z.string().max(200), z.number(), z.boolean(), z.null()]))
  .refine((metadata) => Object.keys(metadata).every((key) => !FORBIDDEN_METADATA_KEY.test(key)), {
    message: 'Audit metadata must not contain secrets or personal data',
  })

export type AuditMetadata = z.infer<typeof auditMetadataSchema>
