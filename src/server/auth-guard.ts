// Server-side role and ownership checks. Every server function that touches protected data
// calls one of these; route guards in the UI are never enough (AGENTS.md §4).
import { auth, ROLES, type Role } from './auth'

export type SessionUser = {
  id: string
  name: string
  email: string
  role: Role
}

export class AuthError extends Error {
  constructor(
    readonly status: 401 | 403,
    message: string,
  ) {
    super(message)
  }
}

/** Returns the signed-in user, or null. Banned users have no session. */
export async function getSessionUser(headers: Headers): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers })
  if (!session) return null
  const role = session.user.role === ROLES.admin ? ROLES.admin : ROLES.customer
  return { id: session.user.id, name: session.user.name, email: session.user.email, role }
}

export async function requireSession(headers: Headers): Promise<SessionUser> {
  const user = await getSessionUser(headers)
  if (!user) throw new AuthError(401, 'Not signed in')
  return user
}

export async function requireAdmin(headers: Headers): Promise<SessionUser> {
  const user = await requireSession(headers)
  if (user.role !== ROLES.admin) throw new AuthError(403, 'Admin only')
  return user
}

export async function requireCustomer(headers: Headers): Promise<SessionUser> {
  const user = await requireSession(headers)
  if (user.role !== ROLES.customer) throw new AuthError(403, 'Customer only')
  return user
}

/** A customer may only act on records they own. Admin flows use requireAdmin instead. */
export function requireOwnership(user: SessionUser, ownerId: string) {
  if (user.id !== ownerId) throw new AuthError(403, 'Not the owner')
}
