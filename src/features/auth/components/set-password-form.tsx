import { useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/shared/components/form-field'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { setPasswordSchema } from '../auth.schema'
import { authClient } from '../auth-client'
import { derivePasswordKey, PASSWORD_MIN_LENGTH } from '../password-key'

const EXPIRED_LINK = 'Tautan ini sudah tidak berlaku. Minta tautan baru ke admin Temukala.'
const NETWORK_ERROR = 'Kata sandi belum tersimpan. Periksa koneksi, lalu coba lagi.'

type SetPasswordFormProps = {
  /** From the link, read-only: it is the salt of the derived key. */
  email: string
  token: string
}

export function SetPasswordForm({ email, token }: SetPasswordFormProps) {
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: { password: '', confirmPassword: '' },
    validators: { onBlur: setPasswordSchema, onSubmit: setPasswordSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        const newPassword = await derivePasswordKey(email, value.password)
        const { error } = await authClient.resetPassword({ newPassword, token })
        if (error) {
          setFormError(error.status === 400 ? EXPIRED_LINK : NETWORK_ERROR)
          return
        }
        toast.success('Kata sandi berhasil disimpan. Silakan masuk.')
        await navigate({ to: '/login' })
      } catch {
        setFormError(NETWORK_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        // Ignore repeat submits (e.g. Enter) while the key is being derived.
        if (form.state.isSubmitting) return
        form.handleSubmit()
      }}
    >
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">Email</p>
        <p className="text-sm break-all text-muted-foreground">{email}</p>
      </div>
      {/* Lets password managers save the new password under the right account. */}
      <input type="hidden" name="username" autoComplete="username" value={email} />
      <form.Field name="password">
        {(field) => (
          <FormField
            field={field}
            label="Kata sandi baru"
            description={`Minimal ${PASSWORD_MIN_LENGTH} karakter.`}
          >
            {(control) => (
              <Input
                {...control}
                type="password"
                autoComplete="new-password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="confirmPassword">
        {(field) => (
          <FormField field={field} label="Ulangi kata sandi">
            {(control) => (
              <Input
                {...control}
                type="password"
                autoComplete="new-password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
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
          <Button type="submit" className="w-full" aria-disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {isSubmitting ? 'Menyimpan…' : 'Simpan kata sandi'}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
