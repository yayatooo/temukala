import type { AnyFieldApi } from '@tanstack/react-form'
import { type ReactNode, useId } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/ui/field'

/** Props to spread on the control (Input, Textarea, …) so label, description and error are linked. */
export type FormFieldControlProps = {
  id: string
  name: string
  'aria-invalid': boolean
  'aria-describedby'?: string
}

type FormFieldProps = {
  field: AnyFieldApi
  label: string
  description?: string
  children: (control: FormFieldControlProps) => ReactNode
}

/**
 * Label + control + description + validation error for one TanStack Form field.
 * Errors show after the field is touched (blur or submit).
 */
export function FormField({ field, label, description, children }: FormFieldProps) {
  // Unique per form instance: two forms with the same field names can share a page.
  const id = `${useId()}-${field.name}`
  const descriptionId = description ? `${id}-description` : undefined
  const errorId = `${id}-error`
  const errors = field.state.meta.isTouched ? toFieldErrors(field.state.meta.errors) : []
  const invalid = errors.length > 0
  const describedBy = [descriptionId, invalid ? errorId : undefined].filter(Boolean).join(' ')

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children({
        id,
        name: field.name,
        'aria-invalid': invalid,
        'aria-describedby': describedBy || undefined,
      })}
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      {invalid ? <FieldError id={errorId} errors={errors} /> : null}
    </Field>
  )
}

function toFieldErrors(errors: unknown[]): { message: string }[] {
  const messages: { message: string }[] = []
  for (const error of errors) {
    const message = toMessage(error)
    if (message) messages.push({ message })
  }
  return messages
}

// TanStack Form returns plain strings or Standard Schema issues (Zod) depending on the validator.
function toMessage(error: unknown): string | undefined {
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return typeof error.message === 'string' ? error.message : undefined
  }
  return undefined
}
