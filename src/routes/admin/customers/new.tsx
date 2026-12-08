import { createFileRoute, redirect } from '@tanstack/react-router'

// Customers are created in a dialog on the list now; old links and bookmarks land there.
export const Route = createFileRoute('/admin/customers/new')({
  beforeLoad: () => {
    throw redirect({ to: '/admin/customers', search: { create: true } })
  },
})
