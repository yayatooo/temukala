import { createFileRoute, notFound } from '@tanstack/react-router'
import { z } from 'zod'
import { ThemeDemo } from '@/features/landing/components/theme-demo'
import { findTheme } from '@/themes/registry'

// Full demo of one theme with sample content (M12). `?embed=true` is the phone mockup version.
export const Route = createFileRoute('/themes/$themeId')({
  validateSearch: z.object({ embed: z.boolean().optional().catch(undefined) }),
  beforeLoad: ({ params }) => {
    if (!findTheme(params.themeId)) throw notFound()
  },
  head: ({ params }) => {
    const theme = findTheme(params.themeId)
    return {
      meta: [
        { title: theme ? `Demo tema ${theme.name} · Temukala` : 'Tema · Temukala' },
        { name: 'description', content: theme?.description ?? '' },
        // Sample content: keep demos out of search results.
        { name: 'robots', content: 'noindex' },
      ],
    }
  },
  component: DemoPage,
  notFoundComponent: () => (
    <main className="flex min-h-svh items-center justify-center p-8 text-center">
      <p>Tema tidak ditemukan.</p>
    </main>
  ),
})

function DemoPage() {
  const { themeId } = Route.useParams()
  const { embed } = Route.useSearch()
  const theme = findTheme(themeId)
  if (!theme) return null
  return <ThemeDemo theme={theme} embed={embed === true} />
}
