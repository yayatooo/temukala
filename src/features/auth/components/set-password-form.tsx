import { useForm } from '@tanstack/react-form'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/shared/components/form-field'
import { focusFirstInvalidField } from '@/shared/lib/focus-first-invalid-field'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { setPasswordSchema } from '../auth.schema'
import { authClient } from '../auth-client'
import { derivePasswordKey, PASSWORD_MIN_LENGTH } from '../password-key'
import { PasswordInput } from './password-input'

const TOO_MANY_ATTEMPTS = 'Terlalu banyak percobaan. Coba lagi dalam satu menit.'
const SERVER_ERROR = 'Kata sandi belum tersimpan. Coba lagi beberapa saat lagi.'
const NETWORK_ERROR = 'Kata sandi belum tersimpan. Periksa koneksi, lalu coba lagi.'

type SetPasswordFormProps = {
  /** From the link, read-only: it is the salt of the derived key. */
  email: string
  token: string
}

export function SetPasswordForm({ email, token }: SetPasswordFormProps) {
  const navigate = useNavigate()
  const router = useRouter()
  const emailId = useId()
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: { password: '', confirmPassword: '' },
    validators: { onBlur: setPasswordSchema, onSubmit: setPasswordSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        const newPassword = await derivePasswordKey(email, value.password)
        const { error } = await authClient.resetPassword({ newPassword, token })
        if (error?.code === 'INVALID_TOKEN') {
          // Re-run the route loader: it now finds no valid link and shows the expired state.
          await router.invalidate()
          return
        }
        if (error) {
          setFormError(error.status === 429 ? TOO_MANY_ATTEMPTS : SERVER_ERROR)
          return
        }
      } catch {
        setFormError(NETWORK_ERROR)
        return
      }
      toast.success('Kata sandi berhasil disimpan. Silakan masuk.')
      await navigate({ to: '/login' })
    },
  })

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (event) => {
        event.preventDefault()
        // Ignore repeat submits (e.g. Enter) while the key is being derived.
        if (form.state.isSubmitting) return
        const formElement = event.currentTarget
        await form.handleSubmit()
        if (!form.state.isValid) focusFirstInvalidField(formElement)
      }}
    >
      <div className="space-y-2">
        <Label htmlFor={emailId}>Email</Label>
        {/* Read-only: the password is tied to this email. Also lets password managers save it under the right account. */}
        <Input
          id={emailId}
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          className="bg-muted text-muted-foreground"
        />
      </div>
      <form.Field name="password">
        {(field) => (
          <FormField
            field={field}
            label="Kata sandi baru"
            description={`Minimal ${PASSWORD_MIN_LENGTH} karakter.`}
          >
            {(control) => (
              <PasswordInput
                {...control}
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
              <PasswordInput
                {...control}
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
