import { cn } from 'cn'

/**
 * Classes for the cover's open button while the page cannot open yet (before hydration a tap
 * does nothing). Put `aria-disabled={!openReady}` on the button; never `disabled`, which would
 * drop focus when it becomes usable.
 */
export const openButtonStateClass =
  'transition-opacity duration-200 ease-out motion-reduce:transition-none aria-disabled:cursor-progress aria-disabled:opacity-70'

/**
 * "Buka Undangan", or "Memuat…" until the page can open. Both labels share one grid cell, so
 * the button keeps its width (and a torn or framed shape) when the label changes; the hidden
 * one is `invisible`, so screen readers read only the shown one.
 */
export function OpenInvitationLabel({ ready }: { ready: boolean }) {
  return (
    <span className="grid">
      <span className={cn('[grid-area:1/1]', !ready && 'invisible')}>Buka Undangan</span>
      <span className={cn('[grid-area:1/1]', ready && 'invisible')}>Memuat…</span>
    </span>
  )
}
