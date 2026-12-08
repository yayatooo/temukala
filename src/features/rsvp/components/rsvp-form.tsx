import { useForm } from '@tanstack/react-form'
import { cn } from 'cn'
import { Check, CircleAlert, Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import { submitRsvpFn } from '../rsvp.fn'
import { formatPeople, RSVP_STATUS_LABELS, type RsvpAnswer } from '../rsvp.schema'
import { RSVP_ERRORS, RSVP_UNEXPECTED_ERROR } from './rsvp-labels'

// Rendered inside a public theme (slots.rsvp), so it uses the theme's --theme-* colours.
// Controls rest on --theme-muted (not --theme-line) so their edges reach 3:1 contrast.
const choiceClass =
  'group flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-(--theme-surface) px-4 text-base font-medium ring-1 ring-(--theme-muted) has-checked:bg-(--theme-accent) has-checked:font-semibold has-checked:text-(--theme-on-accent) has-checked:ring-(--theme-accent) has-focus-visible:ring-2 has-focus-visible:ring-(--theme-fg) has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-(--theme-bg)'
const primaryButtonClass =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full bg-(--theme-accent) px-6 text-base font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg) aria-disabled:cursor-not-allowed aria-disabled:opacity-60'
const secondaryButtonClass =
  'inline-flex h-11 items-center justify-center rounded-full border border-(--theme-muted) px-5 text-sm font-medium outline-none hover:bg-(--theme-bg) focus-visible:ring-2 focus-visible:ring-(--theme-fg)'

/** Moves focus to an element when it appears (after a state swap that removed the focused one). */
const focusOnMount = (node: HTMLElement | null) => node?.focus()

type RsvpFormProps = {
  slug: string
  guestKey: string
  maxAttendees: number
  /** The guest's saved answer, if any. */
  answer: RsvpAnswer | null
}

type FormValues = { attending: 'yes' | 'no' | ''; attendees: number }

/**
 * The guest's RSVP on their personal link. Not optimistic: "diterima" is only shown after the
 * server confirmed (optimistic-ui skill: guests must be able to trust it).
 */
export function RsvpForm({ slug, guestKey, maxAttendees, answer: savedAnswer }: RsvpFormProps) {
  const [answer, setAnswer] = useState(savedAnswer)
  const [editing, setEditing] = useState(savedAnswer === null)
  // Focus only moves after the guest acted here, never on page load.
  const [interacted, setInteracted] = useState(false)

  if (answer && !editing) {
    return (
      <div className="mx-auto max-w-sm space-y-4">
        <div
          ref={interacted ? focusOnMount : undefined}
          role="status"
          tabIndex={-1}
          className="space-y-1 rounded-2xl outline-none"
        >
          <p className="text-lg font-medium">
            Terima kasih. Konfirmasi kehadiran Anda telah diterima.
          </p>
          <p className="text-(--theme-muted)">
            Jawaban Anda:{' '}
            {answer.attending
              ? `${RSVP_STATUS_LABELS.attending} · ${formatPeople(answer.attendees)}`
              : RSVP_STATUS_LABELS.declined}
          </p>
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => {
            setInteracted(true)
            setEditing(true)
          }}
        >
          Ubah jawaban
        </button>
      </div>
    )
  }
  return (
    <AnswerForm
      slug={slug}
      guestKey={guestKey}
      maxAttendees={maxAttendees}
      answer={answer}
      focusChoice={interacted}
      onSaved={(saved) => {
        setAnswer(saved)
        setInteracted(true)
        setEditing(false)
      }}
    />
  )
}

function AnswerForm({
  slug,
  guestKey,
  maxAttendees,
  answer,
  focusChoice,
  onSaved,
}: RsvpFormProps & { focusChoice: boolean; onSaved: (answer: RsvpAnswer) => void }) {
  const attendeesId = useId()
  const errorId = useId()
  const [formError, setFormError] = useState<string | null>(null)
  const [choiceMissing, setChoiceMissing] = useState(false)
  const firstChoiceId = useId()
  const defaultValues: FormValues = {
    attending: answer ? (answer.attending ? 'yes' : 'no') : '',
    attendees: answer?.attending ? Math.min(answer.attendees, maxAttendees) : 1,
  }

  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      setFormError(null)
      setChoiceMissing(false)
      if (value.attending === '') {
        setChoiceMissing(true)
        setFormError('Pilih salah satu: hadir atau tidak hadir.')
        document.getElementById(firstChoiceId)?.focus()
        return
      }
      try {
        const result = await submitRsvpFn({
          data: {
            slug,
            guestKey,
            answer:
              value.attending === 'yes'
                ? { attending: true, attendees: value.attendees }
                : { attending: false },
          },
        })
        if (!result.ok) {
          setFormError(RSVP_ERRORS[result.code])
          return
        }
        onSaved(result.answer)
      } catch {
        setFormError(RSVP_UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="mx-auto max-w-sm space-y-5 text-left"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.state.isSubmitting) void form.handleSubmit()
      }}
    >
      <form.Field name="attending">
        {(field) => (
          <fieldset className="grid gap-3">
            <legend className="mb-3 w-full text-center text-(--theme-muted)">
              Apakah Anda akan hadir?
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['yes', RSVP_STATUS_LABELS.attending],
                  ['no', RSVP_STATUS_LABELS.declined],
                ] as const
              ).map(([value, label], index) => (
                <label key={value} className={choiceClass}>
                  <input
                    id={index === 0 ? firstChoiceId : undefined}
                    type="radio"
                    name={field.name}
                    value={value}
                    className="sr-only"
                    checked={field.state.value === value}
                    // On the radios themselves: a fieldset cannot carry aria-invalid.
                    aria-invalid={choiceMissing || undefined}
                    aria-describedby={choiceMissing ? errorId : undefined}
                    // Opened with "Ubah jawaban": continue on the current answer.
                    ref={focusChoice && field.state.value === value ? focusOnMount : undefined}
                    onChange={() => {
                      setChoiceMissing(false)
                      field.handleChange(value)
                    }}
                  />
                  <Check className="hidden size-4 group-has-checked:block" aria-hidden="true" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </form.Field>

      <form.Subscribe selector={(state) => state.values.attending}>
        {(attending) =>
          attending === 'yes' && maxAttendees > 1 ? (
            <form.Field name="attendees">
              {(field) => (
                <div className="space-y-2">
                  <label htmlFor={attendeesId} className="block text-center text-(--theme-muted)">
                    Jumlah orang yang hadir (termasuk Anda)
                  </label>
                  <select
                    id={attendeesId}
                    className="h-12 w-full rounded-2xl bg-(--theme-surface) px-4 text-base ring-1 ring-(--theme-muted) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg)"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(Number(event.target.value))}
                  >
                    {Array.from({ length: maxAttendees }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {formatPeople(count)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </form.Field>
          ) : null
        }
      </form.Subscribe>

      {formError ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center justify-center gap-2 rounded-xl bg-(--theme-bg) px-3 py-2 text-sm font-medium ring-1 ring-(--theme-muted)"
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {formError}
        </p>
      ) : null}

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(submitting) => (
          <button
            type="submit"
            aria-disabled={submitting}
            className={cn(primaryButtonClass, 'w-full')}
          >
            {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {submitting ? 'Mengirim…' : answer ? 'Perbarui konfirmasi' : 'Kirim konfirmasi'}
          </button>
        )}
      </form.Subscribe>
    </form>
  )
}

/** On the general link: RSVP needs the guest's personal link (ADR 0015). */
export function RsvpPersonalLinkNote() {
  return (
    <p className="mx-auto max-w-sm text-pretty text-(--theme-muted)">
      Konfirmasi kehadiran dapat dikirim melalui tautan undangan pribadi yang Anda terima dari
      pengirim undangan.
    </p>
  )
}
