import { createFileRoute, redirect } from '@tanstack/react-router'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { ROLES } from '@/features/auth/roles'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import { getDraftPreviewFn } from '@/features/invitations/invitations.fn'
import { findTheme } from '@/themes/registry'

// The customer's own draft, rendered like the public page (full screen, new tab). The server
// function checks the customer again; this guard only routes the browser.
export const Route = createFileRoute('/preview')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login' })
    if (user.role !== ROLES.customer) throw redirect({ to: '/admin' })
  },
  loader: () => getDraftPreviewFn(),
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: () => ({
    meta: [
      { name: 'robots', content: 'noindex, nofollow' },
      { title: 'Pratinjau undangan · Temukala' },
    ],
  }),
  component: PreviewPage,
})

function PreviewPage() {
  const preview = Route.useLoaderData()
  if (!preview.ok) return <InvitationStatus state="unavailable" />
  const theme = findTheme(preview.themeId)
  if (!theme) return <InvitationStatus state="unavailable" />
  return (
    <>
      <p
        role="note"
        className="fixed inset-x-0 top-0 z-50 bg-foreground/90 px-4 py-2 text-center text-sm text-background"
      >
        Pratinjau draf. Tamu belum melihat perubahan ini sampai Anda menerbitkannya.
      </p>
      <theme.Component content={preview.content} media={preview.media} />
    </>
  )
}
