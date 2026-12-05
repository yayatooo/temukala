import { createFileRoute } from '@tanstack/react-router'
import { adminSetupSchema } from '@/features/auth/auth.schema'
import {
  bootstrapFirstAdmin,
  FirstAdminExistsError,
  isAuthorizedSetupRequest,
} from '@/features/auth/auth.service'
import { env } from '@/server/env'

// One-time endpoint to create the first admin (see docs/runbook.md).
// Requires ADMIN_SETUP_TOKEN; refuses once an admin exists. Remove the secret afterwards.
export const Route = createFileRoute('/api/setup/admin')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAuthorizedSetupRequest(request.headers, env.ADMIN_SETUP_TOKEN)) {
          return Response.json({ error: 'not_found' }, { status: 404 })
        }
        const parsed = adminSetupSchema.safeParse(await request.json().catch(() => null))
        if (!parsed.success) return Response.json({ error: 'invalid_input' }, { status: 400 })

        try {
          const link = await bootstrapFirstAdmin(parsed.data)
          return Response.json(
            { inviteUrl: link.url, expiresAt: link.expiresAt.toISOString() },
            { status: 201 },
          )
        } catch (error) {
          if (error instanceof FirstAdminExistsError) {
            return Response.json({ error: 'admin_exists' }, { status: 409 })
          }
          throw error
        }
      },
    },
  },
})
