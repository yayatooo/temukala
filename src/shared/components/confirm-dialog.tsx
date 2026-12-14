import { Loader2 } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'

const DEFAULT_ERROR_MESSAGE = 'Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi.'

/**
 * Throw this from `onConfirm` when the server refused the action with a reason the user
 * should read (e.g. "Media ini masih dipakai"). Any other error shows `errorMessage`.
 */
export class ConfirmActionError extends Error {}

type ConfirmDialogProps = {
  /** The element that opens the dialog. Omit it when the dialog is controlled (e.g. opened from a menu item). */
  trigger?: ReactNode
  /** Controlled mode: pass both `open` and `onOpenChange`. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'default' | 'destructive'
  /**
   * Runs the action. The dialog stays open (and shows a pending state) until it resolves,
   * so success is only shown after the server confirms. If it throws, the dialog stays
   * open and shows `errorMessage`.
   */
  onConfirm: () => Promise<void> | void
  errorMessage?: string
  /** Where focus goes on close. Default: the trigger; a controlled dialog without one has none. */
  onCloseAutoFocus?: (event: Event) => void
  /** Extra content between the description and the buttons (e.g. a typed confirmation). */
  children?: ReactNode
  /** Keeps the confirm button unusable (e.g. until the confirmation text matches). */
  confirmDisabled?: boolean
}

export function ConfirmDialog({
  trigger,
  open: openProp,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Batal',
  tone = 'default',
  onConfirm,
  errorMessage = DEFAULT_ERROR_MESSAGE,
  onCloseAutoFocus,
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const open = openProp ?? uncontrolledOpen

  function setOpen(nextOpen: boolean) {
    if (openProp === undefined) setUncontrolledOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (pending) return
    setOpen(nextOpen)
    if (!nextOpen) setFailure(null)
  }

  async function handleConfirm() {
    if (pending || confirmDisabled) return
    setPending(true)
    setFailure(null)
    try {
      await onConfirm()
      setOpen(false)
    } catch (error) {
      setFailure(error instanceof ConfirmActionError ? error.message : errorMessage)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent showCloseButton={false} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {failure ? (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {cancelLabel}
            </Button>
          </DialogClose>
          {/* aria-disabled (not disabled) keeps keyboard focus on the button while pending. */}
          <Button
            variant={tone === 'destructive' ? 'destructive' : 'default'}
            onClick={handleConfirm}
            aria-disabled={pending || confirmDisabled}
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
