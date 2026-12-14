import { useForm } from '@tanstack/react-form'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { FormField } from '@/shared/components/form-field'
import { focusFirstInvalidField } from '@/shared/lib/focus-first-invalid-field'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { getCurrentUser } from '../auth.fn'
import { signInSchema } from '../auth.schema'
import { authClient } from '../auth-client'
import { derivePasswordKey } from '../password-key'
import { ROLES } from '../roles'
import { PasswordInput } from './password-input'

const SIGN_IN_ERRORS: Record<number, string> = {
  401: 'Email atau kata sandi salah.',
  403: 'Akun Anda sedang dinonaktifkan. Hubungi admin Temukala.',
  429: 'Terlalu banyak percobaan. Coba lagi dalam satu menit.',
}
const SERVER_ERROR = 'Gagal masuk. Coba lagi beberapa saat lagi.'
const NETWORK_ERROR = 'Gagal masuk. Periksa koneksi, lalu coba lagi.'

export function LoginForm() {
  const navigate = useNavigate()
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)

  async function goToHome() {
    try {
      const user = await getCurrentUser()
      await router.invalidate()
      await navigate({ to: user?.role === ROLES.admin ? '/admin' : '/dashboard' })
    } catch {
      // Signed in already; let the layout guards route the user.
      window.location.assign('/dashboard')
    }
  }

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onBlur: signInSchema, onSubmit: signInSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      let signedIn = false
      try {
        // The raw password never leaves the device (see the hashing ADR).
        const passwordKey = await derivePasswordKey(value.email, value.password)
        const { error } = await authClient.signIn.email({
          email: value.email.trim(),
          password: passwordKey,
        })
        if (error) setFormError(SIGN_IN_ERRORS[error.status] ?? SERVER_ERROR)
        else signedIn = true
      } catch {
        setFormError(NETWORK_ERROR)
      }
      if (signedIn) await goToHome()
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
      <form.Field name="email">
        {(field) => (
          <FormField field={field} label="Email">
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="username"
                inputMode="email"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="password">
        {(field) => (
          <FormField field={field} label="Kata sandi">
            {(control) => (
              <PasswordInput
                {...control}
                autoComplete="current-password"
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
            {isSubmitting ? 'Memproses…' : 'Masuk'}
          </Button>
        )}
      </form.Subscribe>
      {/* No self-service reset in the pilot: the admin creates a reset link. */}
      <p className="text-center text-sm text-muted-foreground">
        Lupa kata sandi? Hubungi admin Temukala untuk mendapatkan tautan atur ulang.
      </p>
    </form>
  )
}
