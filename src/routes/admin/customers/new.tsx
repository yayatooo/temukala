import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import {
  CreateCustomerForm,
  type CreatedCustomer,
} from '@/features/customers/components/create-customer-form'
import { OneTimeLink } from '@/features/customers/components/one-time-link'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'

export const Route = createFileRoute('/admin/customers/new')({
  head: () => ({ meta: [{ title: 'Tambah customer · Admin · Temukala' }] }),
  component: NewCustomerPage,
})

function NewCustomerPage() {
  const [created, setCreated] = useState<CreatedCustomer | null>(null)
  return (
    <div className="max-w-xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/admin/customers">
          <ArrowLeft aria-hidden="true" />
          Customer
        </Link>
      </Button>
      <PageHeader
        title="Tambah customer"
        description="Membuat akun customer, undangan draf, dan akses pilot gratis sekaligus."
      />
      {created ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CircleCheck className="size-5 text-primary" aria-hidden="true" />
              {created.name} sudah dibuat
            </CardTitle>
            <CardDescription>
              Kirim link aktivasi ini ke customer (misalnya lewat WhatsApp). Customer membukanya
              untuk mengatur kata sandi, lalu bisa masuk.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <OneTimeLink
              label="Link aktivasi"
              url={created.inviteLink.url}
              expiresAt={created.inviteLink.expiresAt}
            />
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/admin/customers/$customerId" params={{ customerId: created.customerId }}>
                  Lihat customer
                </Link>
              </Button>
              <Button type="button" variant="outline" onClick={() => setCreated(null)}>
                Tambah customer lain
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <CreateCustomerForm onCreated={setCreated} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
