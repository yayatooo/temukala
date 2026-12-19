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
import { coverNameFontSize } from './cover-name-fit'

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

        {/* RSVP before the gifts (Yato, 2026-12-19): the guest answers first. */}
        {content.rsvp.enabled && slots?.rsvp ? (
          <Section title="Konfirmasi kehadiran">{slots.rsvp}</Section>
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
 * Full-screen opening card in the drawn frame, after the concept's first page: the names in
 * chalk lettering, "Kepada Yth." and the guest right below them, the couple's illustration (the
 * cover photo) at the bottom with "Buka Undangan" over it. Names and photo render on the server
 * (LCP).
 */
function Cover({ content, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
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
        <div className="@container flex flex-1 flex-col items-center gap-4 text-center">
          {/* Sized from the names' measured widths against this text box (cqw) and capped by the
              screen height, so no word breaks and short phones keep the button in view. The box is
              as wide as the names and centred in the frame; it may reach 5 % into the frame's side
              padding on each side (still clear of the drawn lines), which cover-name-fit.ts counts. */}
          <h1
            className="kertas-script w-fit max-w-[110%] py-1 text-left break-words"
            style={{ fontSize: coverNameFontSize(shortName(first), shortName(second)) }}
          >
            {/*
              Like the concept's lettering: the first name on the left, a small "&" right after it
              dropping between the lines, the second name indented below with tight leading.
              Padding (not translate), so a long name never crosses the frame.
            */}
            <span className="block">
              {shortName(first)}
              <span
                aria-hidden="true"
                className="ml-[0.1em] inline-block align-[-0.45em] text-[0.55em]"
              >
                &amp;
              </span>
            </span>
            <span className="sr-only"> dan </span>
            {/* Indent in em (not %): the box's width comes from its text. Same as SECOND_LINE_INDENT_EM. */}
            <span className="-mt-[0.15em] block pl-[0.8em]">{shortName(second)}</span>
          </h1>

          {/*
            No cover title or date on this theme's cover (Yato): the names take that space. The
            date stays on the events and the countdown.
          */}

          {/*
            Below the names: the guest's name, then the illustration. The illustration takes the
            space first (a fixed box, so nothing jumps when it loads; never more than its own height
            at full width, container query; it fades out at the bottom, where the button sits).
            Space it leaves on tall screens goes around the guest's name, a little more below it
            (Yato), so the name sits in the upper part of the gap; on short screens there is none.
          */}
          <div className="@container flex w-full flex-1 flex-col items-center">
            <div aria-hidden="true" className="flex-[2_1_0]" />
            {guestName ? (
              <p className="max-w-full">
                <span className="block text-sm text-(--theme-muted)">Kepada Yth.</span>
                <span className="inline-block border-b border-(--theme-muted) pb-0.5 text-lg font-bold break-words">
                  {guestName}
                </span>
              </p>
            ) : null}
            <div aria-hidden="true" className="min-h-4 flex-[3_1_0]" />
            <div
              className="relative flex min-h-24 w-full flex-[100_1_0] flex-col items-center justify-end"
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
