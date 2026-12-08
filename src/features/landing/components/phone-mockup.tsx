import { cn } from 'cn'

// The phone screen is drawn at a real phone width (390 CSS px) and scaled down, so the theme
// lays out exactly as on a phone.
const SCREEN_WIDTH = 390
const INNER_WIDTH = 236
const SCALE = INNER_WIDTH / SCREEN_WIDTH
const INNER_HEIGHT = 500

type PhoneMockupProps = {
  themeId: string
  /** Names the preview for the page outline; the frame itself is decorative. */
  label: string
  /** Above the fold: load at once. Elsewhere lazily. */
  eager?: boolean
  className?: string
}

/**
 * A live theme preview in a phone frame: the real demo page with sample content in an iframe.
 * Not interactive (inert): the full demo is one link away.
 */
export function PhoneMockup({ themeId, label, eager = false, className }: PhoneMockupProps) {
  return (
    <figure
      className={cn('relative shrink-0 rounded-[2.25rem] bg-[#1f2937] p-2.5 shadow-xl', className)}
      style={{ width: INNER_WIDTH + 20 }}
    >
      <figcaption className="sr-only">{label}</figcaption>
      <div
        inert
        className="overflow-hidden rounded-[1.75rem] bg-white"
        style={{ width: INNER_WIDTH, height: INNER_HEIGHT }}
      >
        <iframe
          src={`/themes/${themeId}?embed=true`}
          title={label}
          loading={eager ? 'eager' : 'lazy'}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none origin-top-left border-0"
          style={{
            width: SCREEN_WIDTH,
            height: INNER_HEIGHT / SCALE,
            transform: `scale(${SCALE})`,
          }}
        />
      </div>
    </figure>
  )
}
