import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import { useState } from 'react'
import { RootErrorPage, RootNotFoundPage } from '@/shared/components/status-page'
import { Toaster } from '@/shared/ui/sonner'
import appCss from '@/styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Temukala' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      // Brand symbol (M12): SVG for modern browsers, PNG fallback, home-screen icon.
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
  // Whole branded pages at the root; below a layout the router defaults render inside it.
  notFoundComponent: RootNotFoundPage,
  errorComponent: RootErrorPage,
})

function RootComponent() {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Toaster />
        <Scripts />
      </body>
    </html>
  )
}
