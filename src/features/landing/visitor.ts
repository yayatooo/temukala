import { ROLES } from '@/features/auth/roles'
import type { Visitor } from './components/site-chrome'

/** Where a signed-in visitor's "Ke dashboard" goes; null when nobody is signed in. */
export function visitorFor(user: { role?: string | null } | null): Visitor {
  if (!user) return null
  return { home: user.role === ROLES.admin ? '/admin' : '/dashboard' }
}
