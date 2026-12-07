import { createFileRoute } from '@tanstack/react-router'
import { isAuthorizedSetupRequest } from '@/features/auth/auth.service'
import { seedDevUsers } from '@/features/auth/dev-seed'
import { seedDevUnfinishedCustomer } from '@/features/customers/dev-seed'
import { seedDevInvitations } from '@/features/invitations/dev-seed'
import { env } from '@/server/env'

// Local development only (`bun run db:seed:local`). In production builds
// `import.meta.env.DEV` is false, so this always answers 404 and the seed code is dropped.
export const Route = createFileRoute('/api/dev/seed')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!import.meta.env.DEV) return Response.json({ error: 'not_found' }, { status: 404 })
        if (!isAuthorizedSetupRequest(request.headers, env.ADMIN_SETUP_TOKEN)) {
          return Response.json({ error: 'not_found' }, { status: 404 })
        }
        // Users first: the sample invitation 'anin-adit' belongs to the dev customer.
        const users = await seedDevUsers()
        const invitations = await seedDevInvitations()
        const unfinishedCustomer = await seedDevUnfinishedCustomer()
        return Response.json({ users, invitations, unfinishedCustomer })
      },
    },
  },
})
