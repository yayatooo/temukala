import { cn } from 'cn'
import type { CSSProperties, ReactNode, Ref } from 'react'

// The phone screen is drawn at a real phone size (CSS px) and scaled down, so the theme lays
// out exactly as on a phone. `--phone-scale` sets the size: 236 of 390 px wide by default.
const DEFAULT_SIZE = '[--screen-width:390px] [--screen-height:826px] [--phone-scale:0.605]'

const FRAME_SCREEN_STYLE: CSSProperties = {
  width: 'calc(var(--screen-width) * var(--phone-scale))',
  height: 'calc(var(--screen-height) * var(--phone-scale))',
}

type PhoneFrameProps = {
  /** Names the preview for the page outline; the frame itself is decorative. */
  label: string
  /** May set another `[--phone-scale:…]`, `[--screen-width:…]` or `[--screen-height:…]`. */
  className?: string
  children: ReactNode
}

/** A phone around one or more `ThemeScreen`s. Not interactive (inert). */
export function PhoneFrame({ label, className, children }: PhoneFrameProps) {
  return (
    <figure
      className={cn(
        'relative isolate w-fit shrink-0 rounded-[2.25rem] bg-[#232830] p-2.5 shadow-xl',
        DEFAULT_SIZE,
        className,
      )}
    >
      <figcaption className="sr-only">{label}</figcaption>
      <div
        inert
        className="relative overflow-hidden rounded-[1.75rem] bg-white"
        style={FRAME_SCREEN_STYLE}
      >
        {children}
      </div>
    </figure>
  )
}

type ThemeScreenProps = {
  themeId: string
  label: string
  className?: string
  ref?: Ref<HTMLIFrameElement>
}

/** The real demo page of a theme, with sample content, filling a `PhoneFrame`. */
export function ThemeScreen({ themeId, label, className, ref }: ThemeScreenProps) {
  return (
    <iframe
      ref={ref}
      src={`/themes/${themeId}?embed=true`}
      title={label}
      // Each preview is a whole page: always lazy, so it never competes with the page's own
      // first paint (the hero text is the LCP element).
      loading="lazy"
      tabIndex={-1}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute top-0 left-0 origin-top-left scale-(--phone-scale) border-0',
        className,
      )}
      style={{ width: 'var(--screen-width)', height: 'var(--screen-height)' }}
    />
  )
}

/** A live theme preview in a phone frame: the full demo is one link away. */
export function PhoneMockup({ themeId, label }: { themeId: string; label: string }) {
  return (
    <PhoneFrame label={label}>
      <ThemeScreen themeId={themeId} label={label} />
    </PhoneFrame>
  )
}
