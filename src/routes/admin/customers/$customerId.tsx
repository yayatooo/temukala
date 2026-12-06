import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ArrowLeft, UserX } from 'lucide-react'
import { CustomerDetail } from '@/features/customers/components/customer-detail'
import { getCustomerFn } from '@/features/customers/customers.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/ui/button'

export const Route = createFileRoute('/admin/customers/$customerId')({
  loader: async ({ params }) => {
    const customer = await getCustomerFn({ data: { customerId: params.customerId } })
    if (!customer) throw notFound()
    return customer
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.name ?? 'Customer'} · Admin · Temukala` }],
  }),
  notFoundComponent: () => (
    <EmptyState
      icon={UserX}
      title="Customer tidak ditemukan"
      description="Customer ini tidak ada atau bukan akun customer."
      action={
        <Button asChild variant="outline">
          <Link to="/admin/customers">Kembali ke daftar customer</Link>
        </Button>
      }
    />
  ),
  component: CustomerPage,
})

function CustomerPage() {
  const customer = Route.useLoaderData()
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/admin/customers">
          <ArrowLeft aria-hidden="true" />
          Customer
        </Link>
      </Button>
      <PageHeader title={customer.name} description={customer.email} />
      <CustomerDetail key={customer.id} customer={customer} />
    </div>
  )
}
