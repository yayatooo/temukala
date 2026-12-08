import { Pause, Play } from 'lucide-react'
import { type RefObject, useState } from 'react'

type MusicPlayerProps = {
  src: string
  /** The theme starts playback from the "Buka Undangan" click (browsers block autoplay). */
  audioRef: RefObject<HTMLAudioElement | null>
  /** Hide the button (not the audio) while the cover is shown. */
  showControl: boolean
}

/** Floating play/pause control. Never autoplays on load. */
export function MusicPlayer({ src, audioRef, showControl }: MusicPlayerProps) {
  const [playing, setPlaying] = useState(false)

  function toggle() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      // Playback can still be refused by the browser; the button simply stays on "play".
      audio.play().catch(() => setPlaying(false))
    } else {
      audio.pause()
    }
  }

  return (
    <>
      {/* biome-ignore lint/a11y/useMediaCaption: background music without speech */}
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {showControl ? (
        <button
          type="button"
          onClick={toggle}
          aria-label="Musik latar"
          aria-pressed={playing}
          className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex size-12 items-center justify-center rounded-full bg-(--theme-accent) text-(--theme-on-accent) shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg)"
        >
          {playing ? (
            <Pause className="size-5" aria-hidden="true" />
          ) : (
            <Play className="size-5" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </>
  )
}
