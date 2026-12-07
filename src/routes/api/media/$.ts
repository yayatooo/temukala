import { createFileRoute } from '@tanstack/react-router'
import { serveMedia } from '@/features/media/media.service'

// Public media files: GET /api/media/<key>. Only ready media is served (see serveMedia).
export const Route = createFileRoute('/api/media/$')({
  server: {
    handlers: {
      GET: ({ request, params }) => serveMedia(request, params._splat ?? ''),
    },
  },
})
