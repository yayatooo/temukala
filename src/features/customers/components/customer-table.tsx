import { Link } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/shared/components/data-table'
import { EmptyState } from '@/shared/components/empty-state'
import { Badge } from '@/shared/ui/badge'
import { CUSTOMER_STATUS, type Customer, formatAccess, INVITATION_STATE } from './customer-labels'

const COLUMNS: DataTableColumn<Customer>[] = [
  {
    id: 'customer',
    header: 'Customer',
    cell: (customer) => (
      <div className="max-w-56 min-w-0">
        <Link
          to="/admin/customers/$customerId"
          params={{ customerId: customer.id }}
          className="block truncate py-1 font-medium text-foreground underline-offset-4 hover:underline"
        >
          {customer.name}
        </Link>
        <p className="truncate text-xs text-muted-foreground">{customer.email}</p>
      </div>
    ),
  },
  {
    id: 'account',
    header: 'Akun',
    cell: (customer) => (
      <Badge variant={CUSTOMER_STATUS[customer.status].tone}>
        {CUSTOMER_STATUS[customer.status].label}
      </Badge>
    ),
  },
  {
    id: 'invitation',
    header: 'Undangan',
    cell: (customer) =>
      customer.invitation ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs">/{customer.invitation.slug}</span>
          <Badge variant={INVITATION_STATE[customer.invitation.state].tone}>
            {INVITATION_STATE[customer.invitation.state].label}
          </Badge>
        </div>
      ) : (
        <span className="text-muted-foreground">Belum ada</span>
      ),
  },
  {
    id: 'access',
    header: 'Akses pilot',
    cell: (customer) =>
      customer.invitation ? (
        <span className="text-sm">{formatAccess(customer.invitation.accessEndsOn)}</span>
      ) : null,
  },
]

export function CustomerTable({ customers, search }: { customers: Customer[]; search?: string }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={customers}
      getRowId={(customer) => customer.id}
      caption="Daftar customer"
      empty={
        search ? (
          <EmptyState
            icon={Users}
            title="Tidak ada hasil"
            description={`Tidak ada customer yang cocok dengan "${search}".`}
          />
        ) : (
          <EmptyState
            icon={Users}
            title="Belum ada customer"
            description="Tambahkan customer pertama untuk memulai pilot."
          />
        )
      }
    />
  )
}
