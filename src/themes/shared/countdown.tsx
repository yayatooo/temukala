import { useEffect, useState } from 'react'
import { getTimeLeft } from '@/features/content/event-time'

const UNITS = [
  ['days', 'Hari'],
  ['hours', 'Jam'],
  ['minutes', 'Menit'],
  ['seconds', 'Detik'],
] as const

/** Days/hours/minutes/seconds until `target`. Styled through the theme's CSS variables. */
export function Countdown({ target }: { target: Date }) {
  // null until mounted: the server and the browser would render different seconds.
  const [now, setNow] = useState<Date | null>(null)

  // Syncs with the system clock: ticks every second while the page is open.
  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const left = now ? getTimeLeft(target, now) : null
  if (now && !left) {
    return <p className="text-center text-lg">Hari bahagia telah tiba.</p>
  }

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-live="off">
      {UNITS.map(([unit, label]) => (
        <div
          key={unit}
          className="flex flex-col items-center rounded-2xl bg-(--theme-surface) px-2 py-3 ring-1 ring-(--theme-line)"
        >
          <span className="font-display text-2xl font-semibold tabular-nums sm:text-3xl">
            {left ? String(left[unit]).padStart(2, '0') : '––'}
          </span>
          <span className="text-xs text-(--theme-muted)">{label}</span>
        </div>
      ))}
    </div>
  )
}
