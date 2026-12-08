import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { CreateCustomerDialog } from '@/features/customers/components/create-customer-dialog'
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
  const { q, create } = Route.useSearch()
  const navigate = useNavigate()
  // The dialog follows the URL (?create=true), so the admin home can open it too.
  const setCreating = (open: boolean) =>
    // replace: Back leaves the page instead of reopening or closing the dialog.
    void navigate({
      to: '/admin/customers',
      search: { q, create: open || undefined },
      replace: true,
    })
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer"
        description="Akun customer pilot beserta undangannya."
        actions={
          <Button type="button" onClick={() => setCreating(true)}>
            <UserPlus aria-hidden="true" />
            Tambah customer
          </Button>
        }
      />
      <CreateCustomerDialog open={create === true} onOpenChange={setCreating} />
      <CustomerSearch search={q} />
      <CustomerTable customers={customers} search={q} />
      {truncated ? (
        <p className="text-sm text-muted-foreground">
          Menampilkan 100 customer terbaru. Gunakan pencarian untuk menemukan yang lain.
        </p>
      ) : null}
    </div>
  )
}
