import { useForm } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { formatPeople, RSVP_LIMITS } from '@/features/rsvp/rsvp.schema'
import { FormField } from '@/shared/components/form-field'
import { focusFirstInvalidField } from '@/shared/lib/focus-first-invalid-field'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { NativeSelect } from '@/shared/ui/native-select'
import { createGuestFn, updateGuestFn } from '../guests.fn'
import { GUEST_LIMITS, type GuestInput, guestInputSchema } from '../guests.schema'
import { GUEST_ERRORS, GUEST_UNEXPECTED_ERROR } from './guest-labels'

type GuestFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Groups already used, offered as suggestions. */
  groups: string[]
  /** Edit this guest; without it the dialog adds guests. */
  guest?: { id: string; name: string; group: string | null; maxAttendees: number }
  /** Where focus goes on close. Default: the trigger; a controlled dialog without one has none. */
  onCloseAutoFocus?: (event: Event) => void
}

/**
 * Add or edit a guest. When adding, the dialog stays open after each guest (the group is kept)
 * so a whole family or office can be entered in one go.
 */
export function GuestFormDialog({
  open,
  onOpenChange,
  groups,
  guest,
  onCloseAutoFocus,
}: GuestFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Top-anchored on phones: the keyboard covers the lower half of the screen. */}
      <DialogContent
        className="max-sm:top-4 max-sm:translate-y-0 sm:max-w-md"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{guest ? 'Ubah tamu' : 'Tambah tamu'}</DialogTitle>
          <DialogDescription>
            {guest
              ? 'Tautan personal tamu tetap sama walaupun namanya diubah.'
              : 'Nama tampil di sampul undangan sebagai penerima.'}
          </DialogDescription>
        </DialogHeader>
        {/* Remounted per open, so every opening starts from the guest's current values. */}
        {open ? (
          <GuestForm groups={groups} guest={guest} onDone={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function GuestForm({
  groups,
  guest,
  onDone,
}: {
  groups: string[]
  guest?: GuestFormDialogProps['guest']
  onDone: () => void
}) {
  const router = useRouter()
  const suggestionsId = useId()
  const nameInput = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const defaultValues: GuestInput = {
    name: guest?.name ?? '',
    group: guest?.group ?? '',
    maxAttendees: guest?.maxAttendees ?? RSVP_LIMITS.defaultMaxAttendees,
  }

  const form = useForm({
    defaultValues,
    validators: { onSubmit: guestInputSchema },
    onSubmit: async ({ value, formApi }) => {
      setFormError(null)
      try {
        const result = guest
          ? await updateGuestFn({ data: { guestId: guest.id, ...value } })
          : await createGuestFn({ data: value })
        if (!result.ok) {
          setFormError(GUEST_ERRORS[result.code])
          return
        }
        await router.invalidate()
        if (guest) {
          toast.success('Data tamu berhasil disimpan.')
          onDone()
          return
        }
        toast.success(`${result.guest.name} ditambahkan.`)
        // The next guest is often from the same group and party size.
        formApi.reset({ name: '', group: value.group, maxAttendees: value.maxAttendees })
        nameInput.current?.focus()
      } catch {
        setFormError(GUEST_UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault()
        if (form.state.isSubmitting) return
        const formElement = event.currentTarget
        await form.handleSubmit()
        focusFirstInvalidField(formElement)
      }}
    >
      <form.Field name="name">
        {(field) => (
          <FormField field={field} label="Nama tamu">
            {(control) => (
              <Input
                {...control}
                ref={nameInput}
                autoComplete="off"
                maxLength={GUEST_LIMITS.nameMax}
                placeholder="mis. Budi Santoso"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="group">
        {(field) => (
          <FormField
            field={field}
            label="Grup (opsional)"
            description="Untuk memilah daftar, mis. Keluarga atau Teman kantor."
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                list={suggestionsId}
                maxLength={GUEST_LIMITS.groupMax}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="maxAttendees">
        {(field) => (
          <FormField
            field={field}
            label="Jumlah orang maksimal"
            description="Termasuk tamu ini. Batas yang bisa dipilih tamu saat konfirmasi kehadiran."
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(Number(event.target.value))}
              >
                {Array.from({ length: RSVP_LIMITS.maxAttendees }, (_, index) => index + 1).map(
                  (count) => (
                    <option key={count} value={count}>
                      {formatPeople(count)}
                    </option>
                  ),
                )}
              </NativeSelect>
            )}
          </FormField>
        )}
      </form.Field>
      <datalist id={suggestionsId}>
        {groups.map((group) => (
          <option key={group} value={group} />
        ))}
      </datalist>
      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {guest ? 'Batal' : 'Selesai'}
        </Button>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(submitting) => (
            <Button type="submit" aria-disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {guest ? 'Simpan' : 'Tambah'}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  )
}
