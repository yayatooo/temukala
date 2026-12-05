import { createFileRoute, Outlet } from '@tanstack/react-router'

// Layout for the customer dashboard.
// TODO(auth): add session guard (beforeLoad) once the auth library is decided.
// A route guard alone is never enough: every customer server function must still check
// role + ownership itself.
export const Route = createFileRoute('/dashboard')({ component: DashboardLayout })

function DashboardLayout() {
  return <Outlet />
}
