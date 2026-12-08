// The opening behaviour every theme shares (M3, shared since M11): a full-screen cover, a short
// slide on "Buka Undangan" (skipped with reduced motion or a second tap), music started from
// that tap, and focus moved into the invitation once the cover is gone.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ResolvedMedia, ThemeProps } from '../types'

export type CoverState = 'shown' | 'leaving' | 'gone'

const subscribeToNothing = () => () => {}

/** false on the server and during hydration, true once the page runs in the browser. */
export const useIsHydrated = () =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )

/** The resolved file for a media reference, if the page has it. */
export function mediaFor(media: ThemeProps['media'], mediaId: string | undefined) {
  return mediaId ? media[mediaId] : undefined
}

/** Without JavaScript the cover cannot open: CSS for <noscript> that shows the invitation. */
export function noScriptStyle(themeClass: string) {
  return `.${themeClass}{height:auto;overflow:visible}.${themeClass} [data-cover]{display:none}`
}

export function useInvitationCover(music: ResolvedMedia | undefined) {
  const [cover, setCover] = useState<CoverState>('shown')
  const audioRef = useRef<HTMLAudioElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const fallbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hydrated = useIsHydrated()

  // Syncs with DOM focus: once the cover is gone (committed, so <main> is no longer inert),
  // move focus from the removed open button to the invitation itself.
  useEffect(() => {
    if (cover === 'gone') mainRef.current?.focus({ preventScroll: true })
  }, [cover])

  // Syncs with the browser timer: drop the unlock fallback if the theme unmounts.
  useEffect(() => () => clearTimeout(fallbackTimer.current), [])

  function finishOpening() {
    clearTimeout(fallbackTimer.current)
    setCover('gone')
  }

  function openInvitation() {
    if (cover === 'leaving') {
      finishOpening() // a second tap skips the rest of the slide
      return
    }
    // Started from the click: browsers allow audio after a user gesture. If refused, the
    // floating control still lets the guest start it.
    if (music) audioRef.current?.play().catch(() => undefined)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishOpening()
      return
    }
    setCover('leaving')
    // Never leave the guest locked behind the cover if `transitionend` does not fire.
    fallbackTimer.current = setTimeout(finishOpening, 1000)
  }

  return {
    cover,
    audioRef,
    mainRef,
    /** <main> stays inert behind the cover, only in the browser (keeps <noscript> usable). */
    mainInert: hydrated && cover !== 'gone',
    openInvitation,
    finishOpening,
  }
}
