// The editor's form setup: one TanStack Form split over section components (withForm), with a
// few field components so each input is one line in the sections.
import { createFormHook, createFormHookContexts, formOptions } from '@tanstack/react-form'
import { createEmptyContent, invitationContentSchema } from '@/features/content/content.schema'
import { FormField } from '@/shared/components/form-field'
import { Input } from '@/shared/ui/input'
import { NativeSelect } from '@/shared/ui/native-select'
import { Textarea } from '@/shared/ui/textarea'

const { fieldContext, formContext, useFieldContext } = createFormHookContexts()

type TextFieldProps = {
  label: string
  description?: string
  type?: 'text' | 'date' | 'time' | 'url'
  placeholder?: string
  inputMode?: 'text' | 'numeric' | 'url'
}

/** A text input for a string field (optional fields are written as '' when empty). */
function TextField({ label, description, type = 'text', placeholder, inputMode }: TextFieldProps) {
  const field = useFieldContext<string | undefined>()
  return (
    <FormField field={field} label={label} description={description}>
      {(control) => (
        <Input
          {...control}
          type={type}
          inputMode={inputMode}
          placeholder={placeholder}
          value={field.state.value ?? ''}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        />
      )}
    </FormField>
  )
}

function TextAreaField({
  label,
  description,
  rows = 3,
}: {
  label: string
  description?: string
  rows?: number
}) {
  const field = useFieldContext<string | undefined>()
  return (
    <FormField field={field} label={label} description={description}>
      {(control) => (
        <Textarea
          {...control}
          rows={rows}
          value={field.state.value ?? ''}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        />
      )}
    </FormField>
  )
}

function SelectField({
  label,
  options,
}: {
  label: string
  options: { value: string; label: string }[]
}) {
  const field = useFieldContext<string>()
  return (
    <FormField field={field} label={label}>
      {(control) => (
        <NativeSelect
          {...control}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      )}
    </FormField>
  )
}

export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, TextAreaField, SelectField },
  formComponents: {},
})

/** Shared by the editor and its sections so they agree on the form's type. */
export const editorFormOptions = formOptions({
  defaultValues: createEmptyContent(),
  validators: { onChange: invitationContentSchema },
})
