import { createFileRoute } from '@tanstack/react-router'
import { checkHealth } from '@/server/health'

export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => {
        const result = await checkHealth()
        return Response.json(result, { status: result.status === 'ok' ? 200 : 503 })
      },
    },
  },
})
