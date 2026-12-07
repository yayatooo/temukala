import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { z } from 'zod'
import { listAuditEntriesFn } from '@/features/audit/audit.fn'
import { auditListSchema } from '@/features/audit/audit.schema'
import { AuditFilters } from '@/features/audit/components/audit-filters'
import { AuditTable } from '@/features/audit/components/audit-table'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/ui/button'

// Page 1 stays out of the URL; search and action filter are shareable links.
const searchSchema = auditListSchema.extend({
  page: z.number().int().min(1).max(10_000).optional().catch(undefined),
})

export const Route = createFileRoute('/admin/audit')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1, q: search.q, action: search.action }),
  loader: ({ deps }) => listAuditEntriesFn({ data: deps }),
  head: () => ({ meta: [{ title: 'Audit log · Admin · Temukala' }] }),
  component: AuditPage,
})

function AuditPage() {
  const { entries, hasMore } = Route.useLoaderData()
  const { page = 1, q, action } = Route.useSearch()
  const navigate = useNavigate()
  const pageLink = (target: number) => ({ q, action, page: target === 1 ? undefined : target })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description="Catatan tindakan penting, terbaru di atas. Catatan tidak dapat diubah atau dihapus."
      />
      <AuditFilters
        q={q}
        action={action}
        onChange={(filters) => void navigate({ to: '/admin/audit', search: filters })}
      />
      {/* Always mounted, so a screen reader announces the text when a search changes it. */}
      <p className="sr-only" aria-live="polite">
        {(q || action) && page === 1
          ? entries.length > 0
            ? `${entries.length}${hasMore ? '+' : ''} catatan ditemukan.`
            : 'Tidak ada catatan yang cocok.'
          : ''}
      </p>
      <AuditTable entries={entries} page={page} filtered={Boolean(q || action)} />
      {page > 1 || hasMore ? (
        <nav aria-label="Halaman audit log" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/audit" search={pageLink(page - 1)}>
                <ChevronLeft aria-hidden="true" />
                Lebih baru
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted-foreground tabular-nums">Halaman {page}</span>
          {hasMore ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/audit" search={pageLink(page + 1)}>
                Lebih lama
                <ChevronRight aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  )
}
