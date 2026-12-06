import { createFileRoute, Link } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { CustomerSearch } from '@/features/customers/components/customer-search'
import { CustomerTable } from '@/features/customers/components/customer-table'
import { listCustomersFn } from '@/features/customers/customers.fn'
import { customerSearchSchema } from '@/features/customers/customers.schema'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/ui/button'

export const Route = createFileRoute('/admin/customers/')({
  validateSearch: customerSearchSchema,
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ deps }) => listCustomersFn({ data: { q: deps.q } }),
  head: () => ({ meta: [{ title: 'Customer · Admin · Temukala' }] }),
  component: CustomersPage,
})

function CustomersPage() {
  const { customers, truncated } = Route.useLoaderData()
  const { q } = Route.useSearch()
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer"
        description="Akun customer pilot beserta undangannya."
        actions={
          <Button asChild>
            <Link to="/admin/customers/new">
              <UserPlus aria-hidden="true" />
              Tambah customer
            </Link>
          </Button>
        }
      />
      <CustomerSearch key={q ?? ''} search={q} />
      <CustomerTable customers={customers} search={q} />
      {truncated ? (
        <p className="text-sm text-muted-foreground">
          Menampilkan 100 customer terbaru. Gunakan pencarian untuk menemukan yang lain.
        </p>
      ) : null}
    </div>
  )
}
