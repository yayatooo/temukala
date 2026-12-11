// Theme "kertas" (2026-12): hand-drawn and warm, after the "Sabil & Sarah" concept. Same content
// contract and opening behaviour as every theme (src/themes/README.md); only the presentation
// differs. Reads content only; never fetches or mutates.
import { cn } from 'cn'
import { MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import type { InvitationContent } from '@/features/content/content.schema'
import { getCoupleNames } from '@/features/content/content-display'
import { getSignature } from '@/features/content/content-words'
import {
  formatEventDate,
  formatEventTime,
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

/** Without JavaScript the cover cannot open, so show the invitation directly. */
const NO_SCRIPT_STYLE = noScriptStyle('theme-kertas')

// The torn edge (clip-path) sits on an inner span: a clip-path on the button itself would also
// cut away its focus ring.
const inkButtonClass =
  'inline-flex shrink-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-4 focus-visible:ring-offset-(--theme-bg)'
const inkFaceClass =
  'kertas-torn inline-flex w-full items-center justify-center gap-2 bg-(--theme-accent) font-bold tracking-[0.15em] text-(--theme-on-accent) uppercase'

type Partner = InvitationContent['couple']['partners'][number]
const shortName = (partner: Partner) => partner.nickname || partner.fullName

export function KertasTheme({ content, media, guest, slots }: ThemeProps) {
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
  const showGifts = content.gift.enabled && content.gift.accounts.length > 0
  const showClosing = content.closing.enabled && content.closing.message !== ''
  const showSignature = showClosing || Boolean(content.words?.hosts || content.words?.hostIntro)

  return (
    <div className={`theme-kertas min-h-svh ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}>
      <noscript>
        <style>{NO_SCRIPT_STYLE}</style>
      </noscript>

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
        className="mx-auto flex max-w-xl flex-col gap-16 px-3 pt-6 pb-28 break-words outline-none"
      >
        <h1 className="sr-only">Undangan pernikahan {coupleNames}</h1>

        {/* Like the concept's second page: opening, the couple, and when and where. */}
        <PaperFrame>
          <div className="space-y-10 text-center">
            {content.words?.opening ? (
              <p className="text-lg leading-relaxed text-pretty whitespace-pre-line">
                {content.words.opening}
              </p>
            ) : null}
            <CoupleSection content={content} media={media} />
            {content.events.length > 0 ? (
              <section aria-labelledby="kertas-acara" className="space-y-8">
                <h2 id="kertas-acara" className="sr-only">
                  Waktu & tempat
                </h2>
                {content.events.map((event, index) => (
                  <EventBlock
                    // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                    key={index}
                    event={event}
                  />
                ))}
              </section>
            ) : null}
          </div>
        </PaperFrame>

        {content.countdown.enabled && mainEvent ? (
          <Section title="Menuju hari bahagia">
            <div className="kertas-countdown">
              <Countdown target={getEventStart(mainEvent)} />
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section title="Cerita kami">
            <ol className="space-y-8">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="space-y-1">
                  {item.date ? (
                    <p className="text-sm tracking-[0.2em] text-(--theme-muted) uppercase">
                      {item.date}
                    </p>
                  ) : null}
                  <h3 className="text-xl font-bold tracking-wide break-words uppercase">
                    {item.title}
                  </h3>
                  <p className="text-pretty whitespace-pre-line">{item.story}</p>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {galleryPhotos.length > 0 ? (
          <Section title="Galeri">
            <Gallery photos={galleryPhotos} />
          </Section>
        ) : null}

        {showGifts ? (
          <Section
            title="Hadiah pernikahan"
            description="Doa restu Anda adalah hadiah terindah. Bila ingin memberi tanda kasih:"
          >
            <ul className="flex flex-wrap justify-center gap-6">
              {content.gift.accounts.map((account, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="kertas-vase w-64 px-6 pt-24 pb-14">
                  <GiftCard {...account} />
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {content.rsvp.enabled && slots?.rsvp ? (
          <Section title="Konfirmasi kehadiran">{slots.rsvp}</Section>
        ) : null}

        {content.rsvp.enabled && content.rsvp.showWishes && slots?.wishes ? (
          <Section title="Ucapan & doa">{slots.wishes}</Section>
        ) : null}

        {/* Like the concept's last page: the closing words and who invites. */}
        {showSignature ? (
          <PaperFrame>
            <section aria-label="Penutup" className="space-y-6 text-center">
              {showClosing ? (
                <p className="text-lg leading-relaxed text-pretty whitespace-pre-line">
                  {content.closing.message}
                </p>
              ) : null}
              <Signature words={content.words} coupleNames={coupleNames} />
            </section>
          </PaperFrame>
        ) : null}

        <footer className="text-center text-xs text-(--theme-muted)">Dibuat dengan Temukala</footer>
      </main>
    </div>
  )
}

/** The hand-drawn frame around a "page": ornament bands top and bottom, lines in between. */
function PaperFrame({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode
  className?: string
  /** Extra classes for the padded content box (the cover makes it a full-height column). */
  contentClassName?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <div aria-hidden="true" className="kertas-frame-top" />
      <div aria-hidden="true" className="kertas-frame-sides" />
      <div aria-hidden="true" className="kertas-frame-bottom" />
      {/* Padding in % of the width keeps the content clear of the drawn bands. */}
      <div className={cn('relative px-[12%] pt-[27%] pb-[24%]', contentClassName)}>{children}</div>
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
 * Full-screen opening card in the drawn frame, after the concept's first page: "Kepada yth"
 * at the top, the names in brush script, the couple's illustration (the cover photo) at the
 * bottom with "Buka Undangan" over it. Names and photo render on the server (LCP).
 */
function Cover({ content, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
  const [first, second] = content.couple.partners
  // Before hydration a tap does nothing: say so instead of ignoring the guest.
  const openReady = useIsHydrated()
  const mainEvent = getMainEvent(content.events)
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
      className={`theme-kertas fixed inset-0 z-50 flex flex-col overflow-y-auto p-2 transition-[opacity,scale] duration-700 ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:transition-none ${
        leaving ? 'scale-105 opacity-0' : ''
      }`}
    >
      {/*
        Width-bounded (also by height, for landscape phones): the frame's % paddings and the
        900 px art must not grow with the screen.
      */}
      <PaperFrame
        className="mx-auto flex w-full max-w-[min(28rem,60svh)] flex-1 flex-col"
        contentClassName="flex flex-1 flex-col pb-[14%]"
      >
        <div className="flex flex-1 flex-col items-center gap-4 text-center">
          {/* Sized by the screen height (short phones keep the button in view), the width and the
              longest word, so a long single name such as "Muhammad" never breaks mid-word. */}
          <h1
            className={cn(
              'kertas-script w-full py-1 text-balance break-words',
              coverNameSizeClass([shortName(first), shortName(second)]),
            )}
          >
            {/* Offsets by padding (not translate), so a long name never crosses the frame. */}
            <span className="block pr-[10%]">{shortName(first)}</span>
            <span aria-hidden="true" className="block pl-[16%] text-[0.6em]">
              &amp;
            </span>
            <span className="sr-only"> dan </span>
            <span className="block pl-[14%]">{shortName(second)}</span>
          </h1>

          {content.cover.title || mainEvent ? (
            <div className="space-y-1 text-sm tracking-[0.2em] text-(--theme-muted) uppercase">
              {content.cover.title ? <p>{content.cover.title}</p> : null}
              {mainEvent ? <p>{formatEventDate(mainEvent)}</p> : null}
            </div>
          ) : null}

          {/*
            The guest's name sits right above the illustration (Yato). The illustration takes only
            the space left (a fixed box, so nothing jumps when it loads), but never more than its
            own height at full width (container query), so the name always touches the drawing;
            extra space stays above the name. It fades out at the bottom, where the button sits.
          */}
          <div className="@container mt-auto flex w-full flex-1 flex-col items-center justify-end gap-3">
            {guestName ? (
              <p className="max-w-full space-y-0.5">
                <span className="block text-sm text-(--theme-muted)">Kepada Yth.</span>
                <span className="inline-block border-b border-(--theme-muted) pb-0.5 text-lg font-bold break-words">
                  {guestName}
                </span>
              </p>
            ) : null}
            <div
              className="relative flex min-h-32 w-full flex-1 flex-col items-center justify-end"
              style={{ maxHeight: `calc(100cqw * ${illustrationRatio(photo)})` }}
            >
              {photo ? (
                <img
                  src={photo.url}
                  alt={photo.alt}
                  width={photo.width || undefined}
                  height={photo.height || undefined}
                  fetchPriority="high"
                  className="absolute inset-0 h-full w-full object-contain object-bottom [mask-image:linear-gradient(to_bottom,black_80%,transparent)]"
                />
              ) : null}
              <button
                type="button"
                onClick={onOpen}
                aria-disabled={!openReady}
                className={cn(inkButtonClass, 'relative mb-1', openButtonStateClass)}
              >
                <span className={cn(inkFaceClass, 'h-12 px-8 text-sm')}>
                  <OpenInvitationLabel ready={openReady} />
                </span>
              </button>
            </div>
          </div>
        </div>
      </PaperFrame>
    </section>
  )
}

/**
 * Font size of the couple's names on the cover: as large as the frame allows for the longest
 * word. Six Hands Chalk is wide (measured: "Anin" 1.9em, "Mawar" 2.5em, "Muhammad" 4.3em,
 * "Kurniawati" 4.2em); a 360 px phone leaves ~225 px per name line inside the frame.
 */
function coverNameSizeClass(names: string[]) {
  const words = names.flatMap((name) => name.split(/\s+/))
  const longestWord = Math.max(...words.map((word) => word.length))
  if (longestWord <= 4) return 'text-[min(6rem,13svh,24vw)] sm:text-[min(7.5rem,14svh)]'
  if (longestWord <= 6) return 'text-[min(5.5rem,12svh,18vw)] sm:text-[min(6.5rem,13svh)]'
  if (longestWord <= 8) return 'text-[min(4.5rem,11svh,14vw)] sm:text-[min(5.5rem,12svh)]'
  return 'text-[min(4rem,10svh,12.5vw)] sm:text-[min(5rem,11svh)]'
}

/** Height per width of the cover illustration; the concept's drawing when sizes are unknown. */
function illustrationRatio(photo: ResolvedMedia | undefined) {
  if (photo?.width && photo.height) return photo.height / photo.width
  return 0.82
}

function CoupleSection({ content, media }: Pick<ThemeProps, 'content' | 'media'>) {
  const [first, second] = content.couple.partners
  return (
    <section aria-label="Mempelai" className="space-y-8">
      <PartnerBlock partner={first} photo={mediaFor(media, first.photo?.mediaId)} />
      <p aria-hidden="true" className="kertas-script text-5xl">
        &amp;
      </p>
      <PartnerBlock partner={second} photo={mediaFor(media, second.photo?.mediaId)} />
    </section>
  )
}

function PartnerBlock({ partner, photo }: { partner: Partner; photo: ResolvedMedia | undefined }) {
  return (
    <div className="flex flex-col items-center gap-3">
      {photo ? (
        <img
          src={photo.url}
          alt={photo.alt}
          width={photo.width || undefined}
          height={photo.height || undefined}
          loading="lazy"
          decoding="async"
          className="aspect-square w-32 rounded-full object-cover ring-2 ring-(--kertas-ink) ring-offset-4 ring-offset-(--theme-bg)"
        />
      ) : null}
      <h2 className="text-xl font-bold tracking-[0.12em] text-balance break-words uppercase">
        {partner.fullName}
      </h2>
      {partner.parents ? (
        <p className="tracking-wide text-pretty break-words text-(--theme-muted)">
          {partner.parents}
        </p>
      ) : null}
      {partner.bio ? <p className="text-pretty whitespace-pre-line">{partner.bio}</p> : null}
    </div>
  )
}

/** One event: its name, then "when" and "where" side by side (like the concept). */
function EventBlock({ event }: { event: InvitationContent['events'][number] }) {
  return (
    <article className="space-y-4">
      <h3 className="text-lg font-bold tracking-[0.15em] break-words uppercase">{event.name}</h3>
      <div className="grid gap-4 text-left tracking-wide uppercase md:grid-cols-2">
        <p className="space-y-1 text-center md:text-left">
          <span className="block">{formatEventDate(event)}</span>
          <span className="block tabular-nums">{formatEventTime(event)}</span>
        </p>
        <p className="space-y-1 text-center md:text-right">
          <span className="block font-bold break-words">{event.venueName}</span>
          <span className="block text-sm text-pretty break-words text-(--theme-muted) normal-case">
            {event.address}
          </span>
        </p>
      </div>
      {event.mapUrl ? (
        <a href={event.mapUrl} target="_blank" rel="noopener noreferrer" className={inkButtonClass}>
          <span className={cn(inkFaceClass, 'h-11 px-5 text-xs')}>
            <MapPin className="size-4" aria-hidden="true" />
            Lihat lokasi
            <span className="sr-only"> (buka di tab baru)</span>
          </span>
        </a>
      ) : null}
    </article>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-6 px-3 text-center">
      <div className="space-y-2">
        {/* Script reads best in title case, never all caps. */}
        <h2 className="kertas-script text-5xl leading-[1.15] text-balance capitalize">{title}</h2>
        <RingDivider />
        {description ? <p className="text-pretty text-(--theme-muted)">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}

/** Two linked rings between short lines (the motif at the top of the concept's frame). */
function RingDivider() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 20"
      className="mx-auto h-5 w-32 text-(--kertas-ink)"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M2 10 H44" strokeLinecap="round" />
      <circle cx="54" cy="10" r="7" />
      <circle cx="64" cy="10" r="7" />
      <path d="M76 10 H118" strokeLinecap="round" />
    </svg>
  )
}

/** "Kami yang berbahagia," and who invites (the couple's names unless the customer set hosts). */
function Signature({
  words,
  coupleNames,
}: {
  words: InvitationContent['words']
  coupleNames: string
}) {
  const signature = getSignature(words, coupleNames)
  return (
    <div className="space-y-2 pt-2">
      {signature.intro ? (
        <p className="whitespace-pre-line text-(--theme-muted)">{signature.intro}</p>
      ) : null}
      <p className="kertas-script text-4xl text-balance break-words whitespace-pre-line">
        {signature.hosts}
      </p>
    </div>
  )
}
