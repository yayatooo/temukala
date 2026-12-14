// Indonesian names of audited actions (audit table and its filter).
import { AUDIT_ACTIONS, type AuditAction } from '../audit.schema'

export const ACTION_LABELS: Record<AuditAction, string> = {
  [AUDIT_ACTIONS.firstAdminCreated]: 'Admin pertama dibuat',
  [AUDIT_ACTIONS.passwordLinkCreated]: 'Tautan kata sandi dibuat',
  [AUDIT_ACTIONS.invitationCreated]: 'Undangan dibuat',
  [AUDIT_ACTIONS.invitationPublished]: 'Undangan diterbitkan',
  [AUDIT_ACTIONS.invitationUnpublished]: 'Undangan ditarik',
  [AUDIT_ACTIONS.customerCreated]: 'Customer dibuat',
  [AUDIT_ACTIONS.customerRenamed]: 'Nama customer diubah',
  [AUDIT_ACTIONS.customerSuspended]: 'Akun ditangguhkan',
  [AUDIT_ACTIONS.customerActivated]: 'Akun diaktifkan',
  [AUDIT_ACTIONS.invitationSuspended]: 'Undangan ditangguhkan',
  [AUDIT_ACTIONS.invitationActivated]: 'Undangan diaktifkan',
  [AUDIT_ACTIONS.invitationAccessChanged]: 'Masa akses diubah',
  [AUDIT_ACTIONS.mediaUploaded]: 'Media diunggah',
  [AUDIT_ACTIONS.mediaDeleted]: 'Media dihapus',
  [AUDIT_ACTIONS.invitationThemeChanged]: 'Tema diganti',
  [AUDIT_ACTIONS.invitationSlugChanged]: 'Alamat undangan diubah',
  [AUDIT_ACTIONS.invitationLinkExpiryChanged]: 'Masa berlaku tautan diubah',
  [AUDIT_ACTIONS.invitationDataDeleted]: 'Data undangan dihapus',
}

export const isKnownAction = (action: string): action is AuditAction =>
  Object.hasOwn(ACTION_LABELS, action)
