import { createFileRoute } from '@tanstack/react-router'
import { servePublicMedia } from '@/features/media/media.service'
import { env } from '@/server/env'

// Public media files: GET /api/media/images/<name> or /api/media/audio/<name>.
// Only ready media is served (see serveMedia); cached per data centre, rate-limited on misses.
export const Route = createFileRoute('/api/media/$')({
  server: {
    handlers: {
      GET: async ({ request, params }) =>
        servePublicMedia(request, params._splat ?? '', {
          // Only a counting key; never stored or logged.
          ip: request.headers.get('cf-connecting-ip'),
          limiter: env.MEDIA_LIMITER,
          // A named cache (standard API): per data centre, like caches.default.
          cache: await caches.open('media'),
        }),
    },
  },
})
