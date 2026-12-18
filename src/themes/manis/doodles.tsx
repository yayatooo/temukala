// The only two doodles of theme "manis": a heart (outline or filled) and a wavy underline,
// one path each, reused everywhere in the theme's red ink (currentColor). The `manis-doodle`
// class runs them through the wobble filter (WobbleFilter) so the pen line shakes a little.
// All decorative: every one is aria-hidden.
import { cn } from 'cn'

/** A slightly lopsided heart, as if drawn with a pen (24 × 24). */
const HEART =
  'M12 20.5C9 18.4 3.6 14.6 2.9 10.2 2.3 6.6 4.6 4 7.6 4.2c2 .1 3.4 1.5 4.3 3.2.9-1.8 2.5-3.3 4.6-3.3 3.1 0 5.1 2.8 4.4 6.1-.9 4.3-5.9 8-8.9 10.3Z'

/** One pen stroke, a little uneven (200 × 16). */
const SQUIGGLE = 'M4 10C30 4 52 14 82 8s58-6 82-1c12 2 20 3 32 0'

/**
 * The filter that makes every doodle's line shake a little (noise displacing the stroke by
 * under 2 px). Rendered once, at the root of the theme; `manis.css` points to its id.
 */
export function WobbleFilter() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <filter id="manis-wobble" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" />
        <feDisplacementMap
          in="SourceGraphic"
          scale="1.8"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  )
}

/** A heart: outline, or filled. Size and tilt come from `className`; the stroke stays 2.2 px. */
export function Heart({ filled = false, className }: { filled?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      overflow="visible"
      className={cn('manis-doodle size-6', className)}
    >
      <path
        d={HEART}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

/** The wavy pen line under a title. */
export function Squiggle({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 16"
      preserveAspectRatio="none"
      overflow="visible"
      className={cn('manis-doodle h-3 w-40', className)}
    >
      <path
        d={SQUIGGLE}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
