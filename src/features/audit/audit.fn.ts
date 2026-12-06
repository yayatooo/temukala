import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { requireAdmin } from '@/server/auth-guard'
import { auditPageSchema } from './audit.schema'
import { listAuditEntries } from './audit.service'

/** Admin only: the audit log, newest first. */
export const listAuditEntriesFn = createServerFn({ method: 'GET' })
  .validator(auditPageSchema)
  .handler(async ({ data }) => {
    await requireAdmin(getRequestHeaders())
    return listAuditEntries({ page: data.page })
  })
