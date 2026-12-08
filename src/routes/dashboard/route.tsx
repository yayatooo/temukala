import { createFileRoute, linkOptions, Outlet, redirect } from '@tanstack/react-router'
import { Images, LayoutDashboard, MessageSquareHeart, PencilLine, Users } from 'lucide-react'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { ROLES } from '@/features/auth/roles'
import { useSignOut } from '@/features/auth/use-sign-out'
import { AppShell, type AppShellNavItem } from '@/shared/components/app-shell'

// Customer dashboard layout. This guard only routes the browser; every customer server
// function still checks role + ownership itself (AGENTS.md §4).
export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login' })
    if (user.role !== ROLES.customer) throw redirect({ to: '/admin' })
    return { user }
  },
  head: () => ({ meta: [{ name: 'robots', content: 'noindex' }] }),
  component: DashboardLayout,
})

const NAV_ITEMS: AppShellNavItem[] = [
  {
    label: 'Ringkasan',
    icon: LayoutDashboard,
    link: linkOptions({ to: '/dashboard' }),
    exact: true,
  },
  { label: 'Edit undangan', icon: PencilLine, link: linkOptions({ to: '/dashboard/editor' }) },
  { label: 'Media', icon: Images, link: linkOptions({ to: '/dashboard/media' }) },
  { label: 'Tamu', icon: Users, link: linkOptions({ to: '/dashboard/guests' }) },
  { label: 'Ucapan', icon: MessageSquareHeart, link: linkOptions({ to: '/dashboard/wishes' }) },
]

function DashboardLayout() {
  const { user } = Route.useRouteContext()
  const signOut = useSignOut()

  return (
    <AppShell
      homeLink={linkOptions({ to: '/dashboard' })}
      navItems={NAV_ITEMS}
      user={user}
      onSignOut={signOut}
    >
      <Outlet />
    </AppShell>
  )
}
