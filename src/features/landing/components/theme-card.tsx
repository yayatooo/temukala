import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { ThemeDefinition } from '@/themes/types'
import { PhoneMockup } from './phone-mockup'

/** One theme in the catalog: live mockup, name, description, link to the full demo. */
export function ThemeCard({
  theme,
}: {
  theme: Pick<ThemeDefinition, 'id' | 'name' | 'description'>
}) {
  return (
    <article className="flex flex-col items-center gap-5 rounded-2xl bg-card p-6 text-center ring-1 ring-foreground/10">
      <PhoneMockup themeId={theme.id} label={`Contoh undangan tema ${theme.name}`} />
      <div className="space-y-1">
        <h3 className="font-display text-xl font-semibold">{theme.name}</h3>
        <p className="text-sm text-pretty text-muted-foreground">{theme.description}</p>
      </div>
      <Link
        to="/themes/$themeId"
        params={{ themeId: theme.id }}
        className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        Lihat demo<span className="sr-only"> tema {theme.name}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  )
}
