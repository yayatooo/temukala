import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { ArrowRight } from 'lucide-react'
import type { ThemeDefinition } from '@/themes/types'
import { PhoneMockup } from './phone-mockup'

/**
 * One theme: name, description and a link to the full demo, optionally with a live mockup.
 * The whole card is clickable (the link's area covers it), so tapping the phone opens the demo.
 */
export function ThemeCard({
  theme,
  mockup = true,
  className,
}: {
  theme: Pick<ThemeDefinition, 'id' | 'name' | 'description'>
  mockup?: boolean
  className?: string
}) {
  return (
    <article
      className={cn(
        'relative flex flex-col items-center gap-5 rounded-2xl p-6 text-center ring-1 ring-foreground/10 transition-shadow hover:shadow-md',
        className,
      )}
    >
      {mockup ? (
        <PhoneMockup themeId={theme.id} label={`Contoh undangan tema ${theme.name}`} />
      ) : null}
      <div className="space-y-1">
        <h3 className="font-display text-xl font-semibold">{theme.name}</h3>
        <p className="text-sm text-pretty text-muted-foreground">{theme.description}</p>
      </div>
      <Link
        to="/themes/$themeId"
        params={{ themeId: theme.id }}
        className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-medium text-primary underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        Lihat demo<span className="sr-only"> tema {theme.name}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  )
}
