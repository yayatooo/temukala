import { useForm } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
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
import { Textarea } from '@/shared/ui/textarea'
import { setShareMessageFn } from '../guests.fn'
import { shareMessageTextSchema } from '../guests.schema'
import {
  DEFAULT_SHARE_MESSAGE,
  renderShareMessage,
  SHARE_MESSAGE_MAX_LENGTH,
  SHARE_PLACEHOLDERS,
  SHARE_TEMPLATES,
} from '../share-message'
import { GUEST_ERRORS, GUEST_UNEXPECTED_ERROR } from './guest-labels'
import { guestLink } from './guest-share'

type ShareMessageDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The saved message; null = the default template. */
  message: string | null
  coupleNames: string
  /** A guest for the preview; a sample name when the list is empty. */
  sample: { name: string; publicId: string } | null
  invitationUrl: string
}

const SAMPLE_GUEST = { name: 'Budi Santoso', publicId: 'contoh1234' }

/** Edit the message sent with every guest's link: templates, placeholders, preview. */
export function ShareMessageDialog(props: ShareMessageDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Pesan undangan</DialogTitle>
          <DialogDescription>
            Dipakai untuk semua tamu saat membagikan tautan. Bagian dalam kurung kurawal terisi
            otomatis untuk tiap tamu.
          </DialogDescription>
        </DialogHeader>
        {/* Remounted per open, so every opening starts from the saved message. */}
        {props.open ? (
          <ShareMessageForm {...props} onDone={() => props.onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ShareMessageForm({
  message,
  coupleNames,
  sample,
  invitationUrl,
  onDone,
}: ShareMessageDialogProps & { onDone: () => void }) {
  const router = useRouter()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const previewGuest = sample ?? SAMPLE_GUEST

  async function save(next: string | null) {
    const result = await setShareMessageFn({ data: { message: next } })
    if (!result.ok) {
      setFormError(GUEST_ERRORS[result.code])
      return false
    }
    await router.invalidate()
    return true
  }

  const form = useForm({
    defaultValues: { message: message ?? DEFAULT_SHARE_MESSAGE },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        if (await save(value.message.trim())) {
          toast.success('Pesan undangan disimpan.')
          onDone()
        }
      } catch {
        setFormError(GUEST_UNEXPECTED_ERROR)
      }
    },
  })

  async function resetToDefault() {
    setFormError(null)
    setResetting(true)
    try {
      if (await save(null)) {
        toast.success('Pesan dikembalikan ke template bawaan.')
        onDone()
      }
    } catch {
      setFormError(GUEST_UNEXPECTED_ERROR)
    } finally {
      setResetting(false)
    }
  }

  /** Puts a placeholder where the cursor is, then puts the cursor right after it. */
  function insertPlaceholder(token: string) {
    const textarea = textareaRef.current
    const current = form.getFieldValue('message')
    const start = textarea?.selectionStart ?? current.length
    const end = textarea?.selectionEnd ?? current.length
    form.setFieldValue('message', current.slice(0, start) + token + current.slice(end))
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(start + token.length, start + token.length)
    })
  }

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
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Mulai dari template</legend>
        <div className="flex flex-wrap gap-2">
          {SHARE_TEMPLATES.map((template) => (
            <Button
              key={template.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => form.setFieldValue('message', template.text)}
            >
              {template.label}
            </Button>
          ))}
        </div>
      </fieldset>

      <form.Field name="message" validators={{ onSubmit: shareMessageTextSchema }}>
        {(field) => (
          <FormField
            field={field}
            label="Pesan"
            description={`${field.state.value.length.toLocaleString('id-ID')} / ${SHARE_MESSAGE_MAX_LENGTH.toLocaleString('id-ID')} karakter`}
          >
            {(control) => (
              <Textarea
                {...control}
                ref={textareaRef}
                rows={10}
                maxLength={SHARE_MESSAGE_MAX_LENGTH}
                className="max-h-[40svh]"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Sisipkan</legend>
        <div className="flex flex-wrap gap-2">
          {SHARE_PLACEHOLDERS.map((placeholder) => (
            <Button
              key={placeholder.token}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => insertPlaceholder(placeholder.token)}
            >
              {placeholder.label}
              <span className="font-mono text-xs text-muted-foreground">{placeholder.token}</span>
            </Button>
          ))}
        </div>
      </fieldset>

      <form.Subscribe selector={(state) => state.values.message}>
        {(text) => (
          <section aria-label="Pratinjau pesan" className="space-y-2">
            <p className="text-sm font-medium">Pratinjau untuk {previewGuest.name}</p>
            <div className="rounded-lg bg-muted p-3 text-sm whitespace-pre-wrap break-words">
              {renderShareMessage(text, {
                guestName: previewGuest.name,
                link: guestLink(invitationUrl, previewGuest),
                coupleNames,
              })}
            </div>
            {text.includes('{tautan}') ? null : (
              <p className="text-sm text-muted-foreground">
                Pesan belum memuat {'{tautan}'}, jadi tautan tamu ditambahkan di akhir pesan.
              </p>
            )}
          </section>
        )}
      </form.Subscribe>

      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter className="sm:justify-between">
        {message !== null ? (
          <Button
            type="button"
            variant="ghost"
            aria-disabled={resetting}
            onClick={() => {
              if (!resetting) void resetToDefault()
            }}
          >
            {resetting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Kembalikan ke bawaan
          </Button>
        ) : (
          <span aria-hidden="true" />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onDone}>
            Batal
          </Button>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <Button type="submit" aria-disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                Simpan pesan
              </Button>
            )}
          </form.Subscribe>
        </div>
      </DialogFooter>
    </form>
  )
}
