import { createFileRoute, notFound } from '@tanstack/react-router'
import { z } from 'zod'
import { ThemeDemo } from '@/features/landing/components/theme-demo'
import { getSiteUrl } from '@/features/landing/landing.fn'
import { marketingHead } from '@/features/landing/marketing-head'
import { themeFontPreloadLinks } from '@/themes/font-preload'
import { findTheme } from '@/themes/registry'

// Full demo of one theme with sample content (M12). `?embed=true` is the phone mockup version.
export const Route = createFileRoute('/themes/$themeId')({
  validateSearch: z.object({ embed: z.boolean().optional().catch(undefined) }),
  beforeLoad: ({ params }) => {
    if (!findTheme(params.themeId)) throw notFound()
  },
  loader: async () => (await getSiteUrl()).siteUrl,
  head: ({ params, loaderData }) => {
    const theme = findTheme(params.themeId)
    const head = marketingHead({
      title: theme ? `Demo tema ${theme.name} · Temukala` : 'Tema · Temukala',
      description: theme?.description,
      siteUrl: loaderData ?? '',
      path: `/themes/${params.themeId}`,
    })
    // Sample content: shareable (Open Graph) but kept out of search results.
    return {
      meta: [...head.meta, { name: 'robots', content: 'noindex' }],
      links: themeFontPreloadLinks(params.themeId),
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
