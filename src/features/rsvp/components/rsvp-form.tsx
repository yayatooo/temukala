import { useForm } from '@tanstack/react-form'
import { cn } from 'cn'
import { Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import { submitRsvpFn } from '../rsvp.fn'
import type { RsvpAnswer } from '../rsvp.schema'
import { formatPeople, RSVP_ERRORS, RSVP_UNEXPECTED_ERROR } from './rsvp-labels'

// Rendered inside a public theme (slots.rsvp), so it uses the theme's --theme-* colours.
const choiceClass =
  'flex min-h-12 cursor-pointer items-center justify-center rounded-2xl bg-(--theme-surface) px-4 text-base font-medium ring-1 ring-(--theme-line) has-checked:bg-(--theme-accent) has-checked:text-(--theme-on-accent) has-checked:ring-(--theme-accent) has-focus-visible:ring-2 has-focus-visible:ring-(--theme-fg)'
const primaryButtonClass =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full bg-(--theme-accent) px-6 text-base font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 aria-disabled:opacity-60'
const secondaryButtonClass =
  'inline-flex h-11 items-center justify-center rounded-full border border-(--theme-muted) px-5 text-sm font-medium outline-none hover:bg-(--theme-bg) focus-visible:ring-2 focus-visible:ring-(--theme-fg)'

type RsvpFormProps = {
  slug: string
  guestKey: string
  maxAttendees: number
  /** The guest's saved answer, if any. */
  answer: RsvpAnswer | null
}

type FormValues = { attending: 'yes' | 'no' | ''; attendees: number }

/**
 * The guest's RSVP on their personal link. Not optimistic: "tersimpan" is only shown after the
 * server confirmed (optimistic-ui skill: guests must be able to trust it).
 */
export function RsvpForm({ slug, guestKey, maxAttendees, answer: savedAnswer }: RsvpFormProps) {
  const [answer, setAnswer] = useState(savedAnswer)
  const [editing, setEditing] = useState(savedAnswer === null)

  if (answer && !editing) {
    return (
      <div className="space-y-4" role="status">
        <p className="text-lg font-medium">
          {answer.attending
            ? `Terima kasih, kami tunggu kehadiran Anda (${formatPeople(answer.attendees)}).`
            : 'Terima kasih atas konfirmasinya. Doa Anda sangat berarti bagi kami.'}
        </p>
        <button type="button" className={secondaryButtonClass} onClick={() => setEditing(true)}>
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
      onSaved={(saved) => {
        setAnswer(saved)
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
  onSaved,
}: RsvpFormProps & { onSaved: (answer: RsvpAnswer) => void }) {
  const attendeesId = useId()
  const errorId = useId()
  const [formError, setFormError] = useState<string | null>(null)
  const defaultValues: FormValues = {
    attending: answer ? (answer.attending ? 'yes' : 'no') : '',
    attendees: answer?.attending ? Math.min(answer.attendees, maxAttendees) : 1,
  }

  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      setFormError(null)
      if (value.attending === '') {
        setFormError('Pilih salah satu: hadir atau tidak hadir.')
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
      aria-describedby={formError ? errorId : undefined}
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.state.isSubmitting) void form.handleSubmit()
      }}
    >
      <form.Field name="attending">
        {(field) => (
          <fieldset className="space-y-3">
            <legend className="mb-3 text-center text-(--theme-muted)">
              Apakah Anda akan hadir?
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['yes', 'Hadir'],
                  ['no', 'Tidak hadir'],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className={choiceClass}>
                  <input
                    type="radio"
                    name={field.name}
                    value={value}
                    className="sr-only"
                    checked={field.state.value === value}
                    onChange={() => field.handleChange(value)}
                  />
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
                    className="h-12 w-full rounded-2xl bg-(--theme-surface) px-4 text-base ring-1 ring-(--theme-line) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg)"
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
        <p id={errorId} role="alert" className="text-center text-sm font-medium">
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
            {answer ? 'Perbarui konfirmasi' : 'Kirim konfirmasi'}
          </button>
        )}
      </form.Subscribe>
    </form>
  )
}

/** On the general link: RSVP needs the guest's personal link (ADR 0015). */
export function RsvpPersonalLinkNote() {
  return (
    <p className="text-pretty text-(--theme-muted)">
      Konfirmasi kehadiran dapat dikirim melalui tautan undangan pribadi yang Anda terima dari
      mempelai.
    </p>
  )
}
