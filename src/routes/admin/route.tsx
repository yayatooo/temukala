import { createFileRoute, Outlet } from '@tanstack/react-router'

// Layout for the admin platform.
// TODO(auth): add server-side role guard (beforeLoad) once the auth library is decided.
// A route guard alone is never enough: every admin server function must still check role itself.
export const Route = createFileRoute('/admin')({ component: AdminLayout })

function AdminLayout() {
  return <Outlet />
}
