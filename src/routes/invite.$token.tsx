import { createFileRoute, Link } from '@tanstack/react-router'
import { getPasswordLink } from '@/features/auth/auth.fn'
import { AuthLayout } from '@/features/auth/components/auth-layout'
import { SetPasswordForm } from '@/features/auth/components/set-password-form'
import { Button } from '@/shared/ui/button'

// Account invite/reset link from the admin (not a wedding invitation link).
export const Route = createFileRoute('/invite/$token')({
  loader: ({ params }) => getPasswordLink({ data: { token: params.token } }),
  head: () => ({
    meta: [{ title: 'Atur kata sandi · Temukala' }, { name: 'robots', content: 'noindex' }],
  }),
  component: SetPasswordPage,
})

function SetPasswordPage() {
  const link = Route.useLoaderData()
  const { token } = Route.useParams()

  if (!link) {
    return (
      <AuthLayout
        title="Tautan tidak berlaku"
        description="Tautan ini sudah dipakai atau kedaluwarsa. Minta tautan baru ke admin Temukala."
      >
        <Button variant="outline" className="w-full" asChild>
          <Link to="/login">Ke halaman masuk</Link>
        </Button>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Atur kata sandi" description="Buat kata sandi untuk akun Temukala Anda.">
      <SetPasswordForm email={link.email} token={token} />
    </AuthLayout>
  )
}
