import { createFileRoute, redirect } from '@tanstack/react-router'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { ROLES } from '@/features/auth/roles'
import { InvitationStatus } from '@/features/invitations/components/invitation-status'
import { getDraftPreviewFn } from '@/features/invitations/invitations.fn'
import { themeFontPreloadLinks } from '@/themes/font-preload'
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
  head: ({ loaderData }) => ({
    meta: [
      { name: 'robots', content: 'noindex, nofollow' },
      { title: 'Pratinjau undangan · Temukala' },
    ],
    links: themeFontPreloadLinks(loaderData?.ok ? loaderData.themeId : undefined),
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
      {/* A small pill above the theme's cover (z-50), never blocking taps on the invitation. */}
      <p
        role="note"
        className="pointer-events-none fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 z-60 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-full bg-foreground/85 px-3 py-1 text-center text-xs text-background"
      >
        Pratinjau draf · tamu belum melihat perubahan ini
      </p>
      <theme.Component content={preview.content} media={preview.media} />
    </>
  )
}
