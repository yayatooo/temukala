import { Link, useBlocker, useRouter } from '@tanstack/react-router'
import { CircleCheck } from 'lucide-react'
import { useRef, useState } from 'react'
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

const LEAVE_WARNING =
  'Tautan aktivasi tidak akan ditampilkan lagi. Pastikan sudah disalin atau dikirim. Jika terlewat, buat tautan baru dari halaman customer.'

type CreateCustomerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Creates a customer from the customer list (few fields, so a dialog is quicker than a page).
 * After creating, the one-time activation link is shown here. It is never shown again, so
 * closing the dialog or leaving the page (Back, a link, closing the tab) asks first.
 */
export function CreateCustomerDialog({ open, onOpenChange }: CreateCustomerDialogProps) {
  const router = useRouter()
  const contentRef = useRef<HTMLDivElement>(null)
  const [created, setCreated] = useState<CreatedCustomer | null>(null)
  /** Leaving the activation link: close the dialog, or start another customer. */
  const [leaving, setLeaving] = useState<'close' | 'another' | null>(null)
  // A dialog closed from outside (e.g. the URL changed) starts fresh next time: adjust state
  // during render instead of syncing in an effect.
  const [shownOpen, setShownOpen] = useState(open)
  if (open !== shownOpen) {
    setShownOpen(open)
    if (!open) setCreated(null)
  }

  // Syncs with the router and the browser: leaving the page while the link is on screen asks.
  // Staying on the customer list (the dialog's own open/close in the URL) never asks: closing
  // already went through "Tutup link aktivasi?", and asking twice could lose the link.
  useBlocker({
    shouldBlockFn: ({ next }) =>
      next.pathname !== '/admin/customers' &&
      !window.confirm(`Tinggalkan halaman ini? ${LEAVE_WARNING}`),
    disabled: !created,
    enableBeforeUnload: () => created !== null,
  })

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
        <DialogContent
          ref={contentRef}
          // A stray tap outside must not throw away a half-filled form (Esc and × still close).
          onInteractOutside={(event) => event.preventDefault()}
          className="max-h-[90dvh] overflow-y-auto max-sm:top-4 max-sm:translate-y-0 sm:max-w-lg"
        >
          {created ? (
            <div className="space-y-5">
              <DialogHeader>
                <DialogTitle
                  ref={focusOnMount}
                  tabIndex={-1}
                  className="flex items-center gap-2 pr-8 break-words outline-none"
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
                label="Tautan aktivasi"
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
        title="Tutup tautan aktivasi?"
        description={LEAVE_WARNING}
        confirmLabel="Lanjutkan"
        // The button that opened it may be gone: focus the dialog's first field or its title.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          const target = contentRef.current?.querySelector<HTMLElement>('input, [tabindex="-1"]')
          target?.focus()
        }}
        onConfirm={() => {
          // "Tambah customer lain" keeps the dialog open with an empty form.
          if (leaving === 'close') close()
          else setCreated(null)
        }}
      />
    </>
  )
}
