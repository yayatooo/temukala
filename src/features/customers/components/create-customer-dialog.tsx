import { Link, useRouter } from '@tanstack/react-router'
import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { CreateCustomerForm, type CreatedCustomer } from './create-customer-form'
import { OneTimeLink } from './one-time-link'

// Moves focus to the success title when the form is replaced, so keyboard and screen reader
// users are not left on <body>. Module-level: React calls it once on mount.
function focusOnMount(element: HTMLElement | null) {
  element?.focus()
}

type CreateCustomerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Creates a customer from the customer list (few fields, so a dialog is quicker than a page).
 * After creating, the one-time activation link is shown here; closing asks first, because the
 * link is never shown again.
 */
export function CreateCustomerDialog({ open, onOpenChange }: CreateCustomerDialogProps) {
  const router = useRouter()
  const [created, setCreated] = useState<CreatedCustomer | null>(null)
  /** Leaving the activation link: close the dialog, or start another customer. */
  const [leaving, setLeaving] = useState<'close' | 'another' | null>(null)

  function close() {
    setCreated(null)
    onOpenChange(false)
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) onOpenChange(true)
          // With an activation link on screen, closing needs a confirmation.
          else if (created) setLeaving('close')
          else close()
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          {created ? (
            <div className="space-y-5">
              <DialogHeader>
                <DialogTitle
                  ref={focusOnMount}
                  tabIndex={-1}
                  className="flex items-center gap-2 outline-none"
                >
                  <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  {created.name} sudah dibuat
                </DialogTitle>
                <DialogDescription>
                  Kirim link aktivasi ini ke customer (misalnya lewat WhatsApp) untuk mengatur kata
                  sandi.
                </DialogDescription>
              </DialogHeader>
              <OneTimeLink
                label="Link aktivasi"
                url={created.inviteLink.url}
                expiresAt={created.inviteLink.expiresAt}
              />
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link
                    to="/admin/customers/$customerId"
                    params={{ customerId: created.customerId }}
                  >
                    Lihat customer
                  </Link>
                </Button>
                <Button type="button" variant="ghost" onClick={() => setLeaving('another')}>
                  Tambah customer lain
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <DialogHeader>
                <DialogTitle>Tambah customer</DialogTitle>
                <DialogDescription>
                  Akun customer, undangan draf, dan akses pilot dibuat sekaligus.
                </DialogDescription>
              </DialogHeader>
              {/* Remounted per open: every opening starts with an empty form. */}
              {open ? (
                <CreateCustomerForm
                  onCreated={(customer) => {
                    setCreated(customer)
                    // The new customer shows up in the list behind the dialog.
                    void router.invalidate()
                  }}
                />
              ) : null}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(next) => {
          if (!next) setLeaving(null)
        }}
        title="Tutup link aktivasi?"
        description="Link aktivasi tidak akan ditampilkan lagi. Pastikan sudah disalin atau dikirim. Jika terlewat, buat link baru dari halaman customer."
        confirmLabel="Lanjutkan"
        onConfirm={() => {
          // "Tambah customer lain" keeps the dialog open with an empty form.
          if (leaving === 'close') close()
          else setCreated(null)
        }}
      />
    </>
  )
}
