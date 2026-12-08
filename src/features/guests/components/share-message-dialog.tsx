import { useForm } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { cn } from 'cn'
import { Loader2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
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
  DEFAULT_SHARE_TEMPLATE,
  renderShareMessage,
  SHARE_MESSAGE_MAX_LENGTH,
  SHARE_PLACEHOLDERS,
  SHARE_TEMPLATES,
  type ShareTemplate,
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
  /** Where focus goes on close (the dialog has no trigger of its own). */
  onCloseAutoFocus?: (event: Event) => void
}

const SAMPLE_GUEST = { name: 'Budi Santoso', publicId: 'contoh1234' }

/** Edit the message sent with every guest's link: templates, placeholders, preview. */
export function ShareMessageDialog(props: ShareMessageDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* Header and footer stay put; only the middle scrolls (phones). */}
      <DialogContent
        className="flex max-h-[90dvh] flex-col sm:max-w-xl"
        onCloseAutoFocus={props.onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>Pesan undangan</DialogTitle>
          <DialogDescription>
            Dipakai untuk semua tamu, lewat WhatsApp maupun menu ⋯ (Instagram dan aplikasi lain).
            Bagian dalam kurung kurawal terisi otomatis untuk tiap tamu.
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
  const previewId = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  /** False until the customer placed the cursor: then inserts go to the end, not the start. */
  const hasCaret = useRef(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  // Kept after closing (`open: false`) so the title stays right during the close animation.
  const [pendingTemplate, setPendingTemplate] = useState<{
    template: ShareTemplate
    open: boolean
  } | null>(null)
  const previewGuest = sample ?? SAMPLE_GUEST
  const savedText = message ?? DEFAULT_SHARE_MESSAGE

  /** Throws ConfirmActionError with a reason the customer can read. */
  async function save(next: string | null) {
    const result = await setShareMessageFn({ data: { message: next } })
    if (!result.ok) throw new ConfirmActionError(GUEST_ERRORS[result.code])
    await router.invalidate()
  }

  const form = useForm({
    defaultValues: { message: savedText },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        await save(value.message.trim())
        toast.success('Pesan undangan disimpan.')
        onDone()
      } catch (error) {
        setFormError(error instanceof ConfirmActionError ? error.message : GUEST_UNEXPECTED_ERROR)
      }
    },
  })

  function applyTemplate(template: ShareTemplate) {
    // The new value puts the cursor at the end, so later inserts go to the end too.
    form.setFieldValue('message', template.text)
    textareaRef.current?.focus({ preventScroll: true })
  }

  /** Own text (not a template, not what is saved) is only replaced after asking. */
  function chooseTemplate(template: ShareTemplate) {
    const current = form.getFieldValue('message')
    const ownText =
      current.trim() !== '' &&
      current !== savedText &&
      !SHARE_TEMPLATES.some((candidate) => candidate.text === current)
    if (ownText) setPendingTemplate({ template, open: true })
    else applyTemplate(template)
  }

  /** Puts a placeholder at the cursor (or at the end), then the cursor right after it. */
  function insertPlaceholder(token: string) {
    const textarea = textareaRef.current
    const current = form.getFieldValue('message')
    const start = hasCaret.current && textarea ? textarea.selectionStart : current.length
    const end = hasCaret.current && textarea ? textarea.selectionEnd : current.length
    form.setFieldValue('message', current.slice(0, start) + token + current.slice(end))
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(start + token.length, start + token.length)
      hasCaret.current = true
    })
  }

  return (
    <form
      noValidate
      className="-mx-4 -mb-4 flex min-h-0 flex-1 flex-col"
      onSubmit={async (event) => {
        event.preventDefault()
        if (form.state.isSubmitting || resetting) return
        const formElement = event.currentTarget
        await form.handleSubmit()
        focusFirstInvalidField(formElement)
      }}
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4">
        <form.Subscribe selector={(state) => state.values.message}>
          {(text) => (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Mulai dari template</legend>
              <div className="flex flex-wrap gap-2">
                {SHARE_TEMPLATES.map((template) => (
                  <Button
                    key={template.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-pressed={text === template.text}
                    className="aria-pressed:border-primary aria-pressed:bg-primary/10"
                    onClick={() => chooseTemplate(template)}
                  >
                    {template.label}
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
        </form.Subscribe>

        <form.Field name="message" validators={{ onSubmit: shareMessageTextSchema }}>
          {(field) => {
            const tooLong = field.state.value.length > SHARE_MESSAGE_MAX_LENGTH
            return (
              <FormField
                field={field}
                label="Pesan"
                description={`${field.state.value.length.toLocaleString('id-ID')} / ${SHARE_MESSAGE_MAX_LENGTH.toLocaleString('id-ID')} karakter${tooLong ? ' (terlalu panjang)' : ''}`}
              >
                {(control) => (
                  <Textarea
                    {...control}
                    ref={textareaRef}
                    rows={10}
                    maxLength={SHARE_MESSAGE_MAX_LENGTH}
                    className={cn(tooLong && 'border-destructive')}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onSelect={() => {
                      hasCaret.current = true
                    }}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </FormField>
            )
          }}
        </form.Field>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Sisipkan ke pesan</legend>
          <div className="flex flex-wrap gap-2">
            {SHARE_PLACEHOLDERS.map((placeholder) => (
              <Button
                key={placeholder.token}
                type="button"
                variant="secondary"
                size="sm"
                aria-label={`Sisipkan ${placeholder.label}`}
                onClick={() => insertPlaceholder(placeholder.token)}
              >
                {placeholder.label}
                <span aria-hidden="true" className="font-mono text-xs text-muted-foreground">
                  {placeholder.token}
                </span>
              </Button>
            ))}
          </div>
        </fieldset>

        <form.Subscribe selector={(state) => state.values.message}>
          {(text) => (
            <section aria-labelledby={previewId} className="space-y-2">
              <p id={previewId} className="text-sm font-medium">
                Pratinjau untuk {previewGuest.name}
                {sample ? '' : ' (contoh)'}
              </p>
              <div className="rounded-lg bg-muted p-3 text-sm break-words whitespace-pre-wrap">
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
      </div>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(submitting) => (
          <DialogFooter className="mx-0 mb-0 sm:justify-between">
            {message !== null ? (
              <ConfirmDialog
                trigger={
                  <Button type="button" variant="ghost" disabled={submitting}>
                    Kembalikan ke bawaan
                  </Button>
                }
                title="Kembalikan ke pesan bawaan?"
                description={`Pesan yang Anda tulis akan dihapus dan diganti template ${DEFAULT_SHARE_TEMPLATE.label}.`}
                confirmLabel="Kembalikan"
                onConfirm={async () => {
                  setResetting(true)
                  try {
                    await save(null)
                    toast.success('Pesan dikembalikan ke template bawaan.')
                    onDone()
                  } finally {
                    setResetting(false)
                  }
                }}
              />
            ) : null}
            <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
              <Button type="button" variant="outline" disabled={submitting} onClick={onDone}>
                Batal
              </Button>
              <Button type="submit" aria-disabled={submitting || resetting}>
                {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                Simpan pesan
              </Button>
            </div>
          </DialogFooter>
        )}
      </form.Subscribe>

      <ConfirmDialog
        open={pendingTemplate?.open ?? false}
        onOpenChange={(open) => {
          if (!open) setPendingTemplate((current) => current && { ...current, open: false })
        }}
        title={`Ganti pesan dengan template ${pendingTemplate?.template.label ?? ''}?`}
        description="Pesan yang sedang Anda tulis akan diganti."
        confirmLabel="Ganti pesan"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          textareaRef.current?.focus({ preventScroll: true })
        }}
        onConfirm={() => {
          if (pendingTemplate) applyTemplate(pendingTemplate.template)
        }}
      />
    </form>
  )
}
