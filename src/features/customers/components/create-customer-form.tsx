import { useForm } from '@tanstack/react-form'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { normalizeSlug } from '@/features/invitations/invitations.schema'
import { FormField } from '@/shared/components/form-field'
import { focusFirstInvalidField } from '@/shared/lib/focus-first-invalid-field'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { NativeSelect } from '@/shared/ui/native-select'
import { themeRegistry } from '@/themes/registry'
import { createCustomerFn } from '../customers.fn'
import { type CreateCustomerInput, createCustomerSchema } from '../customers.schema'
import { AccessDateInput } from './access-date-input'
import {
  ACTION_ERRORS,
  type AdminActionErrorCode,
  CREATE_UNEXPECTED_ERROR,
} from './customer-labels'

export type CreatedCustomer = {
  customerId: string
  name: string
  inviteLink: { url: string; expiresAt: Date }
}

// Server refusals that belong to one field; the rest are shown above the button.
const FIELD_FOR_ERROR: Partial<Record<AdminActionErrorCode, keyof CreateCustomerInput>> = {
  email_onboarded: 'email',
  email_admin: 'email',
  email_banned: 'email',
  email_activated: 'email',
  slug_taken: 'slug',
  slug_invalid: 'slug',
  access_date_past: 'accessEndsOn',
  theme_unavailable: 'themeId',
}

export function CreateCustomerForm({
  onCreated,
}: {
  onCreated: (created: CreatedCustomer) => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const defaultValues: CreateCustomerInput = {
    name: '',
    email: '',
    slug: '',
    themeId: themeRegistry[0]?.id ?? '',
    accessEndsOn: '',
  }

  const form = useForm({
    defaultValues,
    validators: { onBlur: createCustomerSchema, onSubmit: createCustomerSchema },
    onSubmit: async ({ value, formApi }) => {
      setFormError(null)
      try {
        const result = await createCustomerFn({ data: value })
        if (result.ok) {
          if (result.resumed) toast.success('Onboarding yang tertunda berhasil dilanjutkan.')
          onCreated({
            customerId: result.customerId,
            name: value.name,
            inviteLink: result.inviteLink,
          })
          return
        }
        const field = FIELD_FOR_ERROR[result.code]
        if (!field) {
          setFormError(ACTION_ERRORS[result.code])
          return
        }
        formApi.setFieldMeta(field, (meta) => ({
          ...meta,
          isTouched: true,
          errorMap: { ...meta.errorMap, onSubmit: ACTION_ERRORS[result.code] },
        }))
      } catch {
        setFormError(CREATE_UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-5"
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
          <FormField field={field} label="Nama customer">
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="email">
        {(field) => (
          <FormField
            field={field}
            label="Email"
            description="Dipakai untuk masuk. Tidak bisa diubah setelah dibuat."
          >
            {(control) => (
              <Input
                {...control}
                type="email"
                inputMode="email"
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="slug">
        {(field) => (
          <FormField
            field={field}
            label="Alamat undangan"
            description={`Huruf kecil, angka, dan tanda hubung, misalnya anin-adit. Tamu membuka /${field.state.value || 'anin-adit'}.`}
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={field.state.value}
                onBlur={() => {
                  field.handleChange(normalizeSlug(field.state.value))
                  field.handleBlur()
                }}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="themeId">
        {(field) => (
          <FormField field={field} label="Tema">
            {(control) => (
              <NativeSelect
                {...control}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              >
                {themeRegistry.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="accessEndsOn">
        {(field) => (
          <FormField
            field={field}
            label="Akses pilot sampai"
            description="Termasuk tanggal tersebut (WIB). Pilih Tanpa batas jika tidak ada batas."
          >
            {(control) => (
              <AccessDateInput
                control={control}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </FormField>
        )}
      </form.Field>

      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" aria-disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {isSubmitting ? 'Membuat…' : 'Buat customer'}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
