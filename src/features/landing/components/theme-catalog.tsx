import { themeRegistry } from '@/themes/registry'
import { PilotContactLink, SiteFooter, SiteHeader, type Visitor } from './site-chrome'
import { ThemeCard } from './theme-card'

/** `/themes`: every registered theme with a live preview and a link to its full demo. */
export function ThemeCatalog({ visitor }: { visitor: Visitor }) {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader visitor={visitor} />
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Tema undangan
          </h1>
          <p className="text-lg text-pretty text-muted-foreground">
            Setiap tema memakai isi yang sama: ganti kapan saja tanpa mengetik ulang. Buka demo
            untuk melihat undangan seperti yang diterima tamu.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {themeRegistry.map((theme) => (
            <ThemeCard key={theme.id} theme={theme} className="bg-card" />
          ))}
        </div>
        <div className="flex justify-center">
          <PilotContactLink />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
