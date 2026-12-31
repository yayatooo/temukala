import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { FocusEvent, ReactNode } from 'react'
import { themeRegistry } from '@/themes/registry'
import { THEME_COVER_HEIGHT, THEME_COVER_WIDTH, THEME_COVERS } from '../theme-covers'

/** Browsers leave a half-visible theme where it is: bring the one reached by keyboard into view. */
function showFocusedTheme({ currentTarget }: FocusEvent<HTMLAnchorElement>) {
  // Not on a tap: the row would move away under the finger.
  if (!currentTarget.matches(':focus-visible')) return
  currentTarget.scrollIntoView({ block: 'nearest', inline: 'start' })
}

/**
 * Every registered theme with its real cover. Wide screens show them all at once, in a grid
 * whose first cell is the title. Smaller screens get one row to swipe.
 */
export function ThemeGallery({ title }: { title: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-3 px-4 pt-12 pb-9 sm:gap-6 sm:px-6 sm:py-16 lg:grid-cols-4 lg:gap-x-6 lg:py-20">
      {/* Shares the first row with the list, which leaves the first cell empty for it. */}
      <div className="z-10 lg:col-start-1 lg:row-start-1 lg:self-start">{title}</div>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-3 [scrollbar-width:thin] sm:gap-5 sm:pb-6 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:mx-0 lg:grid lg:grid-cols-subgrid lg:gap-x-6 lg:gap-y-12 lg:overflow-visible lg:p-0">
        {themeRegistry.map((theme) => (
          <li
            key={theme.id}
            className="group relative flex w-[13.125rem] shrink-0 snap-start flex-col pb-7 sm:w-[17rem] lg:w-auto lg:first:col-start-2"
          >
            <img
              src={THEME_COVERS[theme.id]}
              alt={`Sampul undangan tema ${theme.name}`}
              width={THEME_COVER_WIDTH}
              height={THEME_COVER_HEIGHT}
              loading="lazy"
              decoding="async"
              className="h-auto w-full rounded-2xl shadow-sm transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none"
            />
            <h3 className="mt-3 font-display text-lg leading-[1.35] font-semibold sm:mt-4 sm:text-[1.375rem]">
              {theme.name}
            </h3>
            {/* Covers the whole theme, with its text at the bottom: a tap on the picture works too. */}
            <Link
              to="/themes/$themeId"
              params={{ themeId: theme.id }}
              onFocus={showFocusedTheme}
              className="absolute inset-0 flex scroll-mt-20 items-end gap-2 rounded-2xl font-medium text-primary underline-offset-4 outline-none group-hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-secondary"
            >
              Lihat demo<span className="sr-only"> tema {theme.name}</span>
              <ArrowRight className="mb-1 size-4" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
