import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { z } from 'zod'
import { listAuditEntriesFn } from '@/features/audit/audit.fn'
import { AuditTable } from '@/features/audit/components/audit-table'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/ui/button'

const searchSchema = z.object({ page: z.number().int().min(1).optional().catch(undefined) })

export const Route = createFileRoute('/admin/audit')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: ({ deps }) => listAuditEntriesFn({ data: { page: deps.page } }),
  head: () => ({ meta: [{ title: 'Audit log · Admin · Temukala' }] }),
  component: AuditPage,
})

function AuditPage() {
  const { entries, hasMore } = Route.useLoaderData()
  const page = Route.useSearch().page ?? 1
  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description="Catatan tindakan penting, terbaru di atas. Catatan tidak dapat diubah atau dihapus."
      />
      <AuditTable entries={entries} page={page} />
      {page > 1 || hasMore ? (
        <nav aria-label="Halaman audit log" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/audit" search={{ page: page - 1 === 1 ? undefined : page - 1 }}>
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
              <Link to="/admin/audit" search={{ page: page + 1 }}>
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
