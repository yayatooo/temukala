import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { findTheme } from '@/themes/registry'
import rsvpElegant from '../assets/rsvp-elegant.webp'
import rsvpGazette from '../assets/rsvp-gazette.webp'
import rsvpKertas from '../assets/rsvp-kertas.webp'
import rsvpManis from '../assets/rsvp-manis.webp'
import { DEMO_GUEST_NAME_MAX, demoGuestMessage, isDemoReadyMessage } from '../demo-guest'
import { PhoneFrame, ThemeScreen } from './phone-mockup'
import { PilotContactLink } from './site-chrome'

// The four themes that differ most. The colour behind the phones comes from each theme's own
// palette; text and controls keep the Temukala colours. `rsvpPicture` is a screenshot of the RSVP
// part of the real guest page with the sample content: retake it when that part changes.
const FIRST_THEME_ID = 'kertas'
const HERO_THEMES = [
  { id: FIRST_THEME_ID, colorClass: 'bg-[#4a2e14]', rsvpPicture: rsvpKertas },
  { id: 'elegant', colorClass: 'bg-[#c9a96a]', rsvpPicture: rsvpElegant },
  { id: 'manis', colorClass: 'bg-[#8e1f1f]', rsvpPicture: rsvpManis },
  { id: 'gazette', colorClass: 'bg-[#a8a398]', rsvpPicture: rsvpGazette },
].map((heroTheme) => ({ ...heroTheme, name: findTheme(heroTheme.id)?.name ?? '' }))

// Below 640px both phones are a smaller model, not a smaller scale: the guest name on the cover
// keeps its size.
const SMALL_SCREEN = 'max-sm:[--screen-width:360px] max-sm:[--screen-height:762px]'

type LandingHeroProps = {
  /** Held by the page: the sample message further down greets the same guest. */
  typedName: string
  onTypedNameChange: (typedName: string) => void
}

/** The new screen fades in over the old one, which leaves once it is hidden. */
const screenFade = (shown: boolean) =>
  cn(
    'transition-opacity motion-reduce:transition-none',
    shown ? 'z-10 duration-300' : 'opacity-0 delay-300 duration-0',
  )

/**
 * The landing hero: a real invitation the visitor can address to a guest and see in four
 * themes. The name goes to the framed demo as a message (see `demo-guest.ts`), so the cover
 * never reloads while typing.
 */
export function LandingHero({ typedName, onTypedNameChange }: LandingHeroProps) {
  const [selectedId, setSelectedId] = useState(FIRST_THEME_ID)
  // The cover on screen: the previous one stays until the selected one is ready.
  const [shownId, setShownId] = useState(FIRST_THEME_ID)
  // Themes that finished loading stay in the phone, so going back to one is immediate.
  const [loadedIds, setLoadedIds] = useState([FIRST_THEME_ID])
  const screens = useRef(new Map<string, HTMLIFrameElement>())
  const nameId = useId()
  const themeGroup = useId()

  // Syncs with the demo pages in the phone: sends them the name and hears when one is ready.
  useEffect(() => {
    function sendName(screen: HTMLIFrameElement) {
      screen.contentWindow?.postMessage(demoGuestMessage(typedName), window.origin)
    }
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.origin || !isDemoReadyMessage(event.data)) return
      for (const [themeId, screen] of screens.current) {
        if (screen.contentWindow !== event.source) continue
        sendName(screen)
        setLoadedIds((ids) => (ids.includes(themeId) ? ids : [...ids, themeId]))
        if (themeId === selectedId) setShownId(themeId)
      }
    }
    screens.current.forEach(sendName)
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [typedName, selectedId])

  function selectTheme(themeId: string) {
    setSelectedId(themeId)
    if (loadedIds.includes(themeId)) setShownId(themeId)
  }

  const shownTheme = HERO_THEMES.find((theme) => theme.id === shownId)

  return (
    <section aria-labelledby="hero-title" className="overflow-x-clip">
      <div className="mx-auto grid max-w-6xl px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-12">
        <div className="space-y-4 pt-8 pb-8 sm:space-y-6 sm:pt-12 sm:pb-10 lg:pt-18 lg:pb-0">
          <p className="font-medium text-muted-foreground">Undangan pernikahan digital</p>
          <h1
            id="hero-title"
            className="font-display text-[2.125rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[4rem]"
          >
            Setiap temu, punya cerita.
          </h1>
          <p className="max-w-[31rem] leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            Kirim undangan dengan nama setiap tamu, lalu pantau siapa yang akan hadir.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/themes">Jelajahi tema</Link>
            </Button>
            <PilotContactLink />
          </div>
        </div>

        {/*
          One form of the brand symbol, enlarged (brand §05). It runs to the right edge of the
          window at every width, so the two phones are centred in the colour you see.
        */}
        <div
          className={cn(
            '-mx-4 flex flex-row-reverse overflow-clip items-center justify-center rounded-tl-[min(11rem,42vw)] pt-8 pb-5 transition-colors duration-300 motion-reduce:transition-none sm:-mx-6 sm:pt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mr-[calc((min(100vw,72rem)-100vw)/2-1.5rem)] lg:ml-0 lg:rounded-tl-[14rem] lg:py-10',
            shownTheme?.colorClass,
          )}
        >
          <PhoneFrame
            label={`Contoh undangan tema ${shownTheme?.name}`}
            className={cn(SMALL_SCREEN, 'z-10 lg:[--phone-scale:0.66] xl:[--phone-scale:0.74]')}
          >
            {HERO_THEMES.map((theme) =>
              theme.id === selectedId || loadedIds.includes(theme.id) ? (
                <ThemeScreen
                  key={theme.id}
                  ref={(screen) => {
                    if (!screen) return
                    screens.current.set(theme.id, screen)
                    return () => {
                      screens.current.delete(theme.id)
                    }
                  }}
                  themeId={theme.id}
                  label={`Contoh undangan tema ${theme.name}`}
                  className={screenFade(theme.id === shownId)}
                />
              ) : null,
            )}
          </PhoneFrame>
          {/* Behind the first phone; on small screens only its left side looks out. */}
          <PhoneFrame
            label={`Halaman RSVP tema ${shownTheme?.name}`}
            className={cn(
              SMALL_SCREEN,
              '-mr-36 [--phone-scale:0.5] sm:-mr-20 lg:-mr-24 lg:[--phone-scale:0.52] xl:-mr-18 xl:[--phone-scale:0.6]',
            )}
          >
            {HERO_THEMES.map((theme) =>
              // A theme's picture is only downloaded once that theme is chosen.
              theme.id === selectedId || loadedIds.includes(theme.id) ? (
                <img
                  key={theme.id}
                  src={theme.rsvpPicture}
                  alt=""
                  loading="lazy"
                  className={cn('absolute inset-0 size-full', screenFade(theme.id === shownId))}
                />
              ) : null,
            )}
          </PhoneFrame>
        </div>

        {/* After the phone: on small screens the input sits right below the name on the cover. */}
        <div className="space-y-3 pt-4 pb-8 sm:space-y-4 sm:pb-14 lg:pt-10 lg:pb-10">
          <div className="max-w-md space-y-2">
            <Label htmlFor={nameId} className="max-sm:text-[0.9375rem]">
              Coba tulis nama tamu
            </Label>
            <Input
              id={nameId}
              value={typedName}
              onChange={(event) => onTypedNameChange(event.target.value)}
              placeholder="Contoh: Bude Ratna"
              maxLength={DEMO_GUEST_NAME_MAX}
              autoComplete="off"
              // When a phone keyboard opens, scroll far enough to keep the name on the cover in view.
              className="h-12 scroll-mt-64 pointer-coarse:h-12 md:text-base"
            />
          </div>
          <fieldset className="grid grid-cols-2 gap-x-3 sm:flex sm:flex-wrap sm:gap-x-6 lg:grid xl:flex xl:gap-x-5">
            <legend className="sr-only">Pilih tema contoh</legend>
            {HERO_THEMES.map((theme) => (
              <label
                key={theme.id}
                className="group relative flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md font-medium text-muted-foreground hover:text-foreground has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background"
              >
                <input
                  type="radio"
                  name={themeGroup}
                  value={theme.id}
                  checked={theme.id === selectedId}
                  onChange={() => selectTheme(theme.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-5 rounded-xs rounded-tl-xl rounded-br-xl ring-offset-2 ring-offset-background group-has-checked:ring-2 group-has-checked:ring-primary',
                    theme.colorClass,
                  )}
                />
                {theme.name}
              </label>
            ))}
          </fieldset>
        </div>
      </div>
    </section>
  )
}
