import { createFileRoute, linkOptions, Outlet, redirect } from '@tanstack/react-router'
import { LayoutDashboard, Palette, ScrollText, Users } from 'lucide-react'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { ROLES } from '@/features/auth/roles'
import { useSignOut } from '@/features/auth/use-sign-out'
import { AppShell, type AppShellNavItem } from '@/shared/components/app-shell'

// Admin platform layout. This guard only routes the browser; every admin server function
// still calls requireAdmin itself (AGENTS.md §4).
export const Route = createFileRoute('/admin')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login' })
    if (user.role !== ROLES.admin) throw redirect({ to: '/dashboard' })
    return { user }
  },
  head: () => ({ meta: [{ name: 'robots', content: 'noindex' }] }),
  component: AdminLayout,
})

const NAV_ITEMS: AppShellNavItem[] = [
  { label: 'Ringkasan', icon: LayoutDashboard, link: linkOptions({ to: '/admin' }), exact: true },
  { label: 'Customer', icon: Users, link: linkOptions({ to: '/admin/customers' }) },
  { label: 'Audit log', icon: ScrollText, link: linkOptions({ to: '/admin/audit' }) },
  { label: 'Tema', icon: Palette, link: linkOptions({ to: '/admin/themes' }) },
]

function AdminLayout() {
  const { user } = Route.useRouteContext()
  const signOut = useSignOut()

  return (
    <AppShell
      homeLink={linkOptions({ to: '/admin' })}
      navItems={NAV_ITEMS}
      user={user}
      onSignOut={signOut}
    >
      <Outlet />
    </AppShell>
  )
}
