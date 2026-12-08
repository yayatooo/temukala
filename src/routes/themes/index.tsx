import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { ThemeCatalog } from '@/features/landing/components/theme-catalog'
import { getSiteUrl } from '@/features/landing/landing.fn'
import { marketingHead } from '@/features/landing/marketing-head'
import { visitorFor } from '@/features/landing/visitor'

// Public theme catalog (M12): live previews of every registered theme.
export const Route = createFileRoute('/themes/')({
  loader: async () => {
    const [user, site] = await Promise.all([getCurrentUser(), getSiteUrl()])
    return { visitor: visitorFor(user), siteUrl: site.siteUrl }
  },
  head: ({ loaderData }) =>
    marketingHead({
      title: 'Tema undangan · Temukala',
      description:
        'Tema undangan pernikahan digital Temukala. Lihat demo setiap tema seperti yang diterima tamu.',
      siteUrl: loaderData?.siteUrl ?? '',
      path: '/themes',
    }),
  component: () => <ThemeCatalog visitor={Route.useLoaderData().visitor} />,
})
