import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '@/features/auth/auth.fn'
import { LandingPage } from '@/features/landing/components/landing-page'
import { getSiteUrl } from '@/features/landing/landing.fn'
import { marketingHead } from '@/features/landing/marketing-head'
import { visitorFor } from '@/features/landing/visitor'

// The public landing page (M12).
export const Route = createFileRoute('/')({
  loader: async () => {
    const [user, site] = await Promise.all([getCurrentUser(), getSiteUrl()])
    return { visitor: visitorFor(user), siteUrl: site.siteUrl }
  },
  head: ({ loaderData }) =>
    marketingHead({
      title: 'Temukala · Undangan pernikahan digital',
      siteUrl: loaderData?.siteUrl ?? '',
      path: '/',
    }),
  component: () => <LandingPage visitor={Route.useLoaderData().visitor} />,
})
