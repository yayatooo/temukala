import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import {
  CreateCustomerForm,
  type CreatedCustomer,
} from '@/features/customers/components/create-customer-form'
import { OneTimeLink } from '@/features/customers/components/one-time-link'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'

export const Route = createFileRoute('/admin/customers/new')({
  head: () => ({ meta: [{ title: 'Tambah customer · Admin · Temukala' }] }),
  component: NewCustomerPage,
})

// Moves focus to the success message when the form is replaced, so keyboard and screen
// reader users are not left on <body>. Module-level: React calls it once on mount.
function focusOnMount(element: HTMLElement | null) {
  element?.focus()
}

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
            <CardTitle>
              <h2 ref={focusOnMount} tabIndex={-1} className="flex items-center gap-2 outline-none">
                <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
                {created.name} sudah dibuat
              </h2>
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
              <Button asChild variant="outline">
                <Link to="/admin/customers/$customerId" params={{ customerId: created.customerId }}>
                  Lihat customer
                </Link>
              </Button>
              <ConfirmDialog
                trigger={
                  <Button type="button" variant="ghost">
                    Tambah customer lain
                  </Button>
                }
                title="Tutup link aktivasi?"
                description="Link aktivasi tidak akan ditampilkan lagi. Pastikan sudah disalin atau dikirim. Jika terlewat, buat link baru dari halaman customer."
                confirmLabel="Lanjutkan"
                onConfirm={() => setCreated(null)}
              />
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
