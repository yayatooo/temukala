import { createFileRoute, redirect } from '@tanstack/react-router'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { AuthLayout } from '@/features/auth/components/auth-layout'
import { LoginForm } from '@/features/auth/components/login-form'
import { ROLES } from '@/features/auth/roles'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (user) throw redirect({ to: user.role === ROLES.admin ? '/admin' : '/dashboard' })
  },
  head: () => ({
    meta: [{ title: 'Masuk · Temukala' }, { name: 'robots', content: 'noindex' }],
  }),
  component: LoginPage,
})

function LoginPage() {
  return (
    <AuthLayout title="Masuk" description="Masuk untuk mengelola undangan Anda.">
      <LoginForm />
    </AuthLayout>
  )
}
