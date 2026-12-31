import { cn } from 'cn'

/** One form of the brand symbol, on its 100 × 88 unit field. */
const SHAPE = 'M0 88 V78 C0 35 35 0 78 0 H100 V16 C100 56 68 88 28 88 Z'

type MeetingShapesProps = {
  className?: string
  /** Colour of the first (top-left) form; Slate Blue unless the background already is. */
  firstClassName?: string
}

/**
 * Brand supergraphic "Meeting Shapes" (brand §05): the two forms of the symbol, enlarged and
 * cropped by the page. Decorative. At most one per viewport, and never behind text.
 */
export function MeetingShapes({ className, firstClassName }: MeetingShapesProps) {
  return (
    <svg
      viewBox="0 0 165 139"
      aria-hidden="true"
      className={cn('pointer-events-none absolute max-w-none', className)}
    >
      <path d={SHAPE} className={cn('fill-(--brand-slate-blue)', firstClassName)} />
      <path d={SHAPE} transform="translate(65 51)" className="fill-(--brand-warm-neutral)" />
    </svg>
  )
}
