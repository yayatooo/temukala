// Theme "manis" (Sweet Rouge, 2026-12): a paper letter a child scribbled on, in one red ink.
// Same content contract and opening behaviour as every theme (src/themes/README.md); only the
// presentation differs. Reads content only; never fetches or mutates.
import { cn } from 'cn'
import { MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import type { InvitationContent, InvitationEvent } from '@/features/content/content.schema'
import { getCoupleNames } from '@/features/content/content-display'
import { getSignature } from '@/features/content/content-words'
import {
  formatEventDate,
  formatEventTime,
  getCalendarMonth,
  getEventStart,
  getMainEvent,
} from '@/features/content/event-time'
import { Countdown } from '../shared/countdown'
import { Gallery } from '../shared/gallery'
import { GiftCard } from '../shared/gift-card'
import { MusicPlayer } from '../shared/music-player'
import { OpenInvitationLabel, openButtonStateClass } from '../shared/open-invitation-label'
import {
  mediaFor,
  noScriptStyle,
  useInvitationCover,
  useIsHydrated,
} from '../shared/use-invitation-cover'
import type { ResolvedMedia, ThemeProps } from '../types'
import { Heart, Squiggle, WobbleFilter } from './doodles'

/** Without JavaScript the cover cannot open, so show the invitation directly. */
const NO_SCRIPT_STYLE = noScriptStyle('theme-manis')

const inkButtonClass =
  'manis-button inline-flex shrink-0 items-center justify-center gap-2 bg-(--theme-accent) font-semibold text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-4 focus-visible:ring-offset-(--theme-bg)'

type Partner = InvitationContent['couple']['partners'][number]
const shortName = (partner: Partner) => partner.nickname || partner.fullName

export function ManisTheme({ content, media, guest, slots }: ThemeProps) {
  const coupleNames = getCoupleNames(content)
  const mainEvent = getMainEvent(content.events)
  const music = content.music.enabled ? mediaFor(media, content.music.track?.mediaId) : undefined
  const galleryPhotos = content.gallery.enabled
    ? content.gallery.photos
        .map((photo) => mediaFor(media, photo.mediaId))
        .filter((photo) => photo !== undefined)
    : []
  const { cover, audioRef, mainRef, mainInert, openInvitation, finishOpening } =
    useInvitationCover(music)
  const showClosing = content.closing.enabled && content.closing.message !== ''
  const showSignature = showClosing || Boolean(content.words?.hosts || content.words?.hostIntro)

  return (
    <div
      className={`theme-manis min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
    >
      <noscript>
        <style>{NO_SCRIPT_STYLE}</style>
      </noscript>
      <WobbleFilter />

      {cover !== 'gone' ? (
        <Cover
          content={content}
          photo={mediaFor(media, content.cover.photo?.mediaId)}
          guestName={guest?.displayName}
          leaving={cover === 'leaving'}
          onOpen={openInvitation}
          onLeft={finishOpening}
        />
      ) : null}

      {/* Before <main> so the music control comes early in the tab order. */}
      {music ? (
        <MusicPlayer src={music.url} audioRef={audioRef} showControl={cover === 'gone'} />
      ) : null}

      <main
        ref={mainRef}
        tabIndex={-1}
        // Behind the cover: not focusable or readable until the guest opens it.
        inert={mainInert}
        // The letter: a framed cream page (a column on a backdrop on wide screens).
        className="manis-page mx-auto flex min-h-svh max-w-xl flex-col gap-12 overflow-x-clip px-5 pt-12 pb-28 break-words outline-none sm:my-10 sm:px-10"
      >
        <h1 className="sr-only">Undangan pernikahan {coupleNames}</h1>

        {/* The opening leads straight into the couple it introduces. */}
        <div className="space-y-10">
          {content.words?.opening ? (
            <p className="text-center text-lg leading-relaxed text-pretty whitespace-pre-line">
              {content.words.opening}
            </p>
          ) : null}
          <CoupleSection content={content} media={media} />
        </div>

        {mainEvent ? (
          <Section title="Catat tanggalnya, ya!" hearts="left">
            <p className="text-lg font-semibold text-(--theme-accent)">
              {formatEventDate(mainEvent)}
            </p>
            <Calendar date={mainEvent.date} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          // The timeline's hearts are its stops: no more on the title.
          <Section title="Jadwal hari bahagia" hearts="none">
            <EventTimeline events={content.events} />
          </Section>
        ) : null}

        {content.countdown.enabled && mainEvent ? (
          <Section title="Tinggal menghitung hari" hearts="right">
            <div className="manis-card manis-text-16">
              <Countdown target={getEventStart(mainEvent)} />
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section title="Cerita kami berdua" hearts="left">
            <ol className="space-y-8">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="space-y-1">
                  {item.date ? (
                    <p className="font-semibold text-(--theme-accent)">{item.date}</p>
                  ) : null}
                  <h3 className="text-lg font-bold text-balance break-words">{item.title}</h3>
                  <p className="text-pretty whitespace-pre-line">{item.story}</p>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {galleryPhotos.length > 0 ? (
          <Section title="Potret kami" hearts="right">
            <div className="manis-gallery px-1">
              <Gallery photos={galleryPhotos} />
            </div>
          </Section>
        ) : null}

        {content.gift.enabled && content.gift.accounts.length > 0 ? (
          <Section
            title="Tanda kasih"
            hearts="left"
            description="Doa restu Anda sudah lebih dari cukup. Namun bila ingin mengirim tanda kasih, bisa lewat sini:"
          >
            <ul className="space-y-8">
              {content.gift.accounts.map((account, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="relative pt-3">
                  {/* One strip of tape holds the paper to the page. */}
                  <span
                    aria-hidden="true"
                    className="manis-tape absolute top-0 left-1/2 z-10 h-7 w-28 -translate-x-1/2 -rotate-3"
                  />
                  <div className="manis-zigzag manis-text-16 px-4 py-5">
                    <GiftCard {...account} />
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {content.rsvp.enabled && slots?.rsvp ? (
          <Section title="Bisa hadir, kan?" hearts="right">
            {slots.rsvp}
          </Section>
        ) : null}

        {content.rsvp.enabled && content.rsvp.showWishes && slots?.wishes ? (
          <Section title="Titip doa & ucapan" hearts="left">
            {slots.wishes}
          </Section>
        ) : null}

        {showSignature ? (
          <section aria-label="Penutup" className="space-y-5 text-center">
            {showClosing ? (
              <p className="text-lg leading-relaxed text-pretty whitespace-pre-line">
                {content.closing.message}
              </p>
            ) : null}
            <Signature words={content.words} coupleNames={coupleNames} />
          </section>
        ) : null}

        <footer className="text-center text-(--theme-muted)">Dibuat dengan Temukala</footer>
      </main>
    </div>
  )
}

type CoverProps = {
  content: InvitationContent
  photo: ResolvedMedia | undefined
  guestName: string | undefined
  leaving: boolean
  onOpen: () => void
  onLeft: () => void
}

/**
 * Full-screen opening page of the letter: "Anin + Adit = cinta" in pen script, the cover photo
 * pasted on with hearts piled on its corner, the date underlined by hand, the guest, and
 * "Buka Undangan". Names and photo render on the server (LCP); the slide is 0.7 s, skippable
 * with a second tap, skipped with reduced motion.
 */
function Cover({ content, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
  const mainEvent = getMainEvent(content.events)
  const [first, second] = content.couple.partners
  // Before hydration a tap does nothing: say so instead of ignoring the guest.
  const openReady = useIsHydrated()
  return (
    <section
      data-cover
      aria-label="Sampul undangan"
      onTransitionEnd={(event) => {
        // Two properties animate; react to one so the cover closes once.
        if (event.target === event.currentTarget && event.propertyName === 'opacity' && leaving) {
          onLeft()
        }
      }}
      // Scrolls on short screens (e.g. inside WhatsApp) so the open button is never cut off.
      // Exit ≤ 900 ms: the shared hook ends the cover after 1000 ms.
      className={`theme-manis fixed inset-0 z-50 flex flex-col overflow-y-auto transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:transition-none sm:p-8 ${
        leaving ? '-translate-y-full opacity-0' : ''
      }`}
    >
      {/* The page grows with its content on short screens (column flex, no height arithmetic). */}
      <div className="manis-page mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center-safe gap-6 px-6 py-10 text-center break-words">
        {content.cover.title ? <p className="text-(--theme-muted)">{content.cover.title}</p> : null}

        <div className="relative">
          <h1 className="manis-script text-5xl leading-tight text-balance break-words">
            {shortName(first)} <span aria-hidden="true">+</span>
            <span className="sr-only"> dan </span> {shortName(second)}
          </h1>
          <p aria-hidden="true" className="manis-script text-4xl">
            = cinta
          </p>
          {/* Without a photo, the hearts pile on the names instead. */}
          {photo ? null : <CornerHearts />}
        </div>

        {photo ? (
          <div className="relative">
            <img
              src={photo.url}
              alt={photo.alt}
              width={photo.width || undefined}
              height={photo.height || undefined}
              fetchPriority="high"
              className="manis-photo aspect-square w-[min(13rem,32svh)] shrink-0 -rotate-3 object-cover"
            />
            <CornerHearts />
          </div>
        ) : null}

        {mainEvent ? (
          <div className="flex flex-col items-center gap-1">
            <p className="text-lg font-semibold text-(--theme-accent)">
              {formatEventDate(mainEvent)}
            </p>
            <Squiggle className="w-40 text-(--theme-accent)" />
          </div>
        ) : null}

        {guestName ? (
          <div className="space-y-1">
            <p className="text-(--theme-muted)">Kepada Yth.</p>
            <p className="text-lg font-semibold break-words">{guestName}</p>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onOpen}
          aria-disabled={!openReady}
          className={cn(inkButtonClass, 'h-12 px-8', openButtonStateClass)}
        >
          <OpenInvitationLabel ready={openReady} />
        </button>
      </div>
    </section>
  )
}

/** Three hearts piled on the top-right corner of what they sit on (photo or names). */
function CornerHearts() {
  return (
    <div aria-hidden="true" className="text-(--theme-accent)">
      <Heart filled className="absolute -top-4 -right-4 size-10 rotate-10" />
      <Heart className="absolute top-3 -right-9 size-6 -rotate-6" />
      <Heart filled className="absolute -bottom-3 -left-3 size-5 -rotate-10" />
    </div>
  )
}

/**
 * The couple: their photos pasted together, overlapping (or one alone), then the names. Hearts
 * pile where the photos meet the edge.
 */
function CoupleSection({ content, media }: Pick<ThemeProps, 'content' | 'media'>) {
  const [first, second] = content.couple.partners
  const firstPhoto = mediaFor(media, first.photo?.mediaId)
  const secondPhoto = mediaFor(media, second.photo?.mediaId)
  const both = Boolean(firstPhoto && secondPhoto)
  return (
    <section aria-label="Mempelai" className="space-y-8 text-center">
      {firstPhoto || secondPhoto ? (
        <div className="relative mx-auto flex w-full max-w-xs items-start justify-center pt-2 pb-4">
          {firstPhoto ? (
            <PastedPhoto
              photo={firstPhoto}
              className={cn('-rotate-3', both ? 'w-[55%]' : 'w-[65%]')}
            />
          ) : null}
          {secondPhoto ? (
            <PastedPhoto
              photo={secondPhoto}
              className={cn('rotate-2', both ? 'mt-12 -ml-[14%] w-[55%]' : 'w-[65%]')}
            />
          ) : null}
          <div aria-hidden="true" className="text-(--theme-accent)">
            <Heart filled className="absolute top-6 -right-1 size-9 rotate-10" />
            <Heart className="absolute top-14 -right-6 size-5 -rotate-6" />
          </div>
        </div>
      ) : null}
      <div className="space-y-4">
        <PartnerNames partner={first} />
        <p aria-hidden="true" className="manis-script text-4xl">
          &amp;
        </p>
        <PartnerNames partner={second} />
      </div>
    </section>
  )
}

function PastedPhoto({ photo, className }: { photo: ResolvedMedia; className: string }) {
  return (
    <img
      src={photo.url}
      alt={photo.alt}
      width={photo.width || undefined}
      height={photo.height || undefined}
      loading="lazy"
      decoding="async"
      className={cn('manis-photo aspect-square shrink-0 object-cover', className)}
    />
  )
}

function PartnerNames({ partner }: { partner: Partner }) {
  return (
    <div className="space-y-2">
      <h2 className="manis-script text-4xl leading-tight text-balance break-words">
        {partner.fullName}
      </h2>
      {partner.parents ? (
        <p className="text-pretty break-words text-(--theme-muted)">{partner.parents}</p>
      ) : null}
      {partner.bio ? <p className="text-pretty whitespace-pre-line">{partner.bio}</p> : null}
    </div>
  )
}

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const

/**
 * The wedding month on a slip of paper stuck on the page, the day inside a red heart.
 * Decorative: the full date is written right above it, so screen readers skip the grid.
 */
function Calendar({ date }: { date: string }) {
  const month = getCalendarMonth(date)
  const days = Array.from({ length: month.daysInMonth }, (_, index) => index + 1)
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-xs rotate-1 bg-(--manis-paper) px-4 pt-3 pb-5 shadow-[0_8px_16px_-8px_rgb(58_20_22/35%)]"
    >
      <p className="manis-script pb-2 text-3xl capitalize">{month.label}</p>
      <div className="grid grid-cols-7 gap-y-1.5 tabular-nums">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="pb-1 font-semibold text-(--theme-muted)">
            {weekday}
          </span>
        ))}
        {days.map((day) => (
          <span
            key={day}
            // The 1st starts under its weekday; the rest flow after it.
            style={day === 1 ? { gridColumnStart: month.leadingBlanks + 1 } : undefined}
            className="relative flex h-8 items-center justify-center"
          >
            {day === month.day ? (
              <>
                <Heart filled className="manis-beat absolute size-10 text-(--theme-accent)" />
                <span className="relative font-bold text-(--theme-on-accent)">{day}</span>
              </>
            ) : (
              day
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * The events down one wavy pen line on the left, a small heart at each stop, everything else on
 * the right: the time large in script, then what, when and where. In the customer's list order.
 */
function EventTimeline({ events }: { events: readonly InvitationEvent[] }) {
  return (
    <div className="relative text-left">
      <div
        aria-hidden="true"
        className="manis-wave manis-doodle absolute top-3 bottom-3 left-0 w-6"
      />
      <ol className="space-y-9">
        {events.map((event, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
          <li key={index} className="relative space-y-1 pl-10">
            {/* A cream disc behind the heart breaks the line at each stop. */}
            <span
              aria-hidden="true"
              className="absolute top-2 left-0 flex size-6 items-center justify-center rounded-full bg-(--theme-bg) text-(--theme-accent)"
            >
              <Heart filled className="size-4" />
            </span>
            <p className="manis-script text-3xl leading-tight tabular-nums">
              {formatEventTime(event)}
            </p>
            <h3 className="text-lg font-bold text-balance break-words">{event.name}</h3>
            <p>{formatEventDate(event)}</p>
            <p className="pt-2 font-semibold break-words">{event.venueName}</p>
            <p className="text-pretty break-words text-(--theme-muted)">{event.address}</p>
            {event.mapUrl ? (
              <a
                href={event.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(inkButtonClass, 'mt-3 h-11 px-5')}
              >
                <MapPin className="size-4" aria-hidden="true" />
                Lihat lokasi
                <span className="sr-only"> (buka di tab baru)</span>
              </a>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * A section: its title in pen script with two hearts piled on one corner (or none, when the
 * section has hearts of its own), underlined by hand.
 */
function Section({
  title,
  hearts,
  description,
  children,
}: {
  title: string
  hearts: 'left' | 'right' | 'none'
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-5 text-center">
      <div className="flex flex-col items-center gap-1">
        {/* As wide as its text (room left for the hearts), so they sit on the title's corner. */}
        <h2 className="manis-script relative w-fit max-w-[calc(100%-4rem)] text-4xl leading-tight text-balance sm:text-5xl">
          {title}
          {hearts === 'none' ? null : (
            <span
              aria-hidden="true"
              className={cn(
                'absolute top-0 text-(--theme-accent)',
                hearts === 'right' ? '-right-8' : '-left-8 -scale-x-100',
              )}
            >
              <Heart filled className="absolute -top-1 left-0 size-6 rotate-10" />
              <Heart className="absolute top-4 left-4 size-4 -rotate-6" />
            </span>
          )}
        </h2>
        <Squiggle className="text-(--theme-accent)" />
        {description ? (
          <p className="pt-2 text-pretty text-(--theme-muted)">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

/**
 * "Kami yang berbahagia," and who invites (the couple's names unless the customer set hosts),
 * with two hearts on the names' corner.
 */
function Signature({
  words,
  coupleNames,
}: {
  words: InvitationContent['words']
  coupleNames: string
}) {
  const signature = getSignature(words, coupleNames)
  return (
    <div className="flex flex-col items-center gap-2">
      {signature.intro ? (
        <p className="whitespace-pre-line text-(--theme-muted)">{signature.intro}</p>
      ) : null}
      <p className="manis-script relative w-fit max-w-[calc(100%-4rem)] text-4xl text-balance break-words whitespace-pre-line">
        {signature.hosts}
        <span aria-hidden="true" className="absolute -top-2 -right-8 text-(--theme-accent)">
          <Heart filled className="absolute top-0 left-0 size-6 rotate-10" />
          <Heart className="absolute top-5 left-4 size-4 -rotate-6" />
        </span>
      </p>
    </div>
  )
}
