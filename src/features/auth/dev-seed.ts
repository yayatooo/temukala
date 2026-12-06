// Local development only: known admin and customer accounts for manual testing.
// Uses the production code paths (browser-side key + peppered hash), so the accounts sign in
// exactly like real ones. Exposed only through the DEV-only /api/dev/seed route.
import { auth } from '@/server/auth'
import { derivePasswordKey } from './password-key'
import { ROLES, type Role } from './roles'

export const DEV_USERS: { email: string; name: string; role: Role; password: string }[] = [
  {
    email: 'admin@temukala.test',
    name: 'Admin Temukala',
    role: ROLES.admin,
    password: 'admin-temukala-123',
  },
  {
    email: 'customer@temukala.test',
    name: 'Aditya Pratama',
    role: ROLES.customer,
    password: 'customer-temukala-123',
  },
]

/** Creates the dev accounts, or resets them (password, role, unbanned) when they exist. */
export async function seedDevUsers() {
  const ctx = await auth.$context
  for (const devUser of DEV_USERS) {
    const passwordKey = await derivePasswordKey(devUser.email, devUser.password)
    const existing = await ctx.internalAdapter.findUserByEmail(devUser.email)

    if (!existing) {
      await auth.api.createUser({
        body: {
          email: devUser.email,
          name: devUser.name,
          role: devUser.role,
          password: passwordKey,
        },
      })
      continue
    }

    const userId = existing.user.id
    await ctx.internalAdapter.updateUser(userId, {
      name: devUser.name,
      role: devUser.role,
      banned: false,
      banReason: null,
      banExpires: null,
    })
    const passwordHash = await ctx.password.hash(passwordKey)
    if (await ctx.internalAdapter.findCredentialAccount(userId)) {
      await ctx.internalAdapter.updatePassword(userId, passwordHash)
    } else {
      await ctx.internalAdapter.createAccount({
        userId,
        providerId: 'credential',
        accountId: userId,
        password: passwordHash,
      })
    }
  }
  return DEV_USERS.map(({ email, role, password }) => ({ email, role, password }))
}
