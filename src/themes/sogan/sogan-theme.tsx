// Theme "sogan": modern Javanese, with kawung batik bands and a gunungan. Reads content only; never fetches or mutates.
import { cn } from 'cn'
import { type ReactNode, useId } from 'react'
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
import { hasLongWord } from '../shared/has-long-word'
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
const NO_SCRIPT_STYLE = noScriptStyle('theme-sogan')

const buttonClass =
  'inline-flex h-12 shrink-0 items-center justify-center gap-2 bg-(--theme-accent) px-8 font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg) rounded-sm'

export function SoganTheme({ content, media, guest, slots }: ThemeProps) {
  const coupleNames = getCoupleNames(content)
  const mainEvent = getMainEvent(content.events)
  const music = content.music.enabled ? mediaFor(media, content.music.track?.mediaId) : undefined
  const galleryPhotos = content.gallery.enabled
    ? content.gallery.photos
        .map((photo) => mediaFor(media, photo.mediaId))
        .filter((photo) => photo !== undefined)
    : []
  const [first, second] = content.couple.partners
  const { cover, audioRef, mainRef, mainInert, openInvitation, finishOpening } =
    useInvitationCover(music)

  return (
    <div
      className={`theme-sogan min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
    >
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
        className="mx-auto flex max-w-xl flex-col gap-20 px-6 pt-12 pb-28 break-words outline-none"
      >
        <h1 className="sr-only">Undangan pernikahan {coupleNames}</h1>

        <div className="space-y-10">
          {content.words?.opening ? (
            <div className="space-y-6 text-center">
              <Gunungan className="mx-auto h-20 w-14 text-(--theme-accent)" />
              <p className="font-serif text-lg leading-relaxed text-pretty whitespace-pre-line">
                {content.words.opening}
              </p>
            </div>
          ) : null}
          <section aria-label="Mempelai" className="space-y-6 text-center">
            <Partner partner={first} photo={mediaFor(media, first.photo?.mediaId)} />
            <Divider />
            <Partner partner={second} photo={mediaFor(media, second.photo?.mediaId)} />
          </section>
        </div>

        {content.countdown.enabled && mainEvent ? (
          <Section eyebrow="Menghitung hari" title="Menanti Hari Bahagia">
            <Countdown target={getEventStart(mainEvent)} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          <Section eyebrow="Waktu dan tempat" title="Rangkaian Acara">
            <div className="space-y-5">
              {content.events.map((event, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <EventCard key={index} event={event} />
              ))}
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section eyebrow="Perjalanan kami" title="Kisah Kami">
            <ol className="space-y-6">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="space-y-2 border-y border-(--theme-line) py-5">
                  {item.date ? (
                    <p className="text-sm font-semibold text-(--theme-accent)">{item.date}</p>
                  ) : null}
                  <h3 className="font-serif text-xl">{item.title}</h3>
                  <p className="text-pretty whitespace-pre-line text-(--theme-muted)">
                    {item.story}
                  </p>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {galleryPhotos.length > 0 ? (
          <Section eyebrow="Momen" title="Galeri">
            <Gallery photos={galleryPhotos} />
          </Section>
        ) : null}

        {content.gift.enabled && content.gift.accounts.length > 0 ? (
          <Section
            eyebrow="Tanda kasih"
            title="Hadiah Pernikahan"
            description="Doa restu Anda adalah hadiah terindah. Bila berkenan memberi tanda kasih, dapat melalui:"
          >
            <div className="space-y-3">
              {content.gift.accounts.map((account, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <GiftCard key={index} {...account} />
              ))}
            </div>
          </Section>
        ) : null}

        {content.rsvp.enabled && slots?.rsvp ? (
          <Section eyebrow="RSVP" title="Konfirmasi Kehadiran">
            {slots.rsvp}
          </Section>
        ) : null}

        {content.rsvp.enabled && content.rsvp.showWishes && slots?.wishes ? (
          <Section eyebrow="Doa restu" title="Ucapan dan Doa">
            {slots.wishes}
          </Section>
        ) : null}

        {content.closing.enabled && content.closing.message ? (
          <Section eyebrow="Matur nuwun" title="Terima Kasih">
            <p className="text-lg leading-relaxed text-pretty whitespace-pre-line font-serif">
              {content.closing.message}
            </p>
            <Signature words={content.words} coupleNames={coupleNames} />
          </Section>
        ) : content.words?.hosts || content.words?.hostIntro ? (
          // Who invites is shown even without a closing message.
          <section className="text-center">
            <Signature words={content.words} coupleNames={coupleNames} />
          </section>
        ) : null}

        <footer className="text-center text-xs text-(--theme-muted)">Dibuat dengan Temukala</footer>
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

type PartnerProps = {
  partner: InvitationContent['couple']['partners'][number]
  photo: ResolvedMedia | undefined
}

type SectionProps = {
  eyebrow: string
  title: string
  description?: string
  children: ReactNode
}

function Signature({
  words,
  coupleNames,
}: {
  words: InvitationContent['words']
  coupleNames: string
}) {
  const signature = getSignature(words, coupleNames)
  return (
    <div className="space-y-2 pt-6">
      {signature.intro ? (
        <p className="whitespace-pre-line text-(--theme-muted)">{signature.intro}</p>
      ) : null}
      <p className="font-serif text-2xl text-balance break-words whitespace-pre-line text-(--theme-accent)">
        {signature.hosts}
      </p>
    </div>
  )
}

function Cover({ content, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
  const mainEvent = getMainEvent(content.events)
  // Before hydration a tap does nothing: say so instead of ignoring the guest.
  const openReady = useIsHydrated()
  const [first, second] = content.couple.partners
  const name = (partner: typeof first) => partner.nickname || partner.fullName
  // A word of 12+ letters gets a smaller size so it stays on one line on a 360px cover.
  const hasLongName = hasLongWord([name(first), name(second)], 11)
  return (
    <section
      data-cover
      aria-label="Sampul undangan"
      onTransitionEnd={(event) => {
        // Several properties animate; react to one so the cover closes once.
        if (event.target === event.currentTarget && event.propertyName === 'opacity' && leaving) {
          onLeft()
        }
      }}
      // Scrolls on short screens (e.g. inside WhatsApp) so the open button is never cut off.
      className={cn(
        'fixed inset-0 z-50 flex flex-col overflow-y-auto bg-(--theme-bg) break-words ease-in motion-reduce:transition-none transition-[opacity,scale] duration-800',
        leaving && 'scale-110 opacity-0',
      )}
    >
      <Kawung />
      <div className="flex flex-1 flex-col items-center justify-center-safe gap-4 px-6 py-5 text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-(--theme-accent) uppercase">
          {content.cover.title || 'Pawiwahan'}
        </p>
        {photo ? (
          <img
            src={photo.url}
            alt={photo.alt}
            width={photo.width || undefined}
            height={photo.height || undefined}
            fetchPriority="high"
            className="sogan-gate h-[26svh] max-h-72 min-h-32 w-44 shrink-0 object-cover sm:w-52"
          />
        ) : (
          <Gunungan className="h-28 w-20 shrink-0 text-(--theme-accent)" />
        )}
        <h1
          className={cn(
            'w-full font-serif text-balance wrap-anywhere sm:text-5xl',
            hasLongName ? 'text-[clamp(1.25rem,8vw,2.25rem)]' : 'text-4xl',
            'leading-tight',
          )}
        >
          <span className="block">{name(first)}</span>
          <span aria-hidden="true" className="block text-xl text-(--theme-accent)">
            &amp;
          </span>
          <span className="sr-only"> dan </span>
          <span className="block">{name(second)}</span>
        </h1>
        {mainEvent ? (
          <p className="text-sm text-(--theme-muted)">{formatEventDate(mainEvent)}</p>
        ) : null}
        {guestName ? (
          <div className="w-full max-w-xs border-y border-(--theme-line) py-2">
            <p className="text-sm text-(--theme-muted)">Kepada Yth.</p>
            <p className="font-serif text-xl">{guestName}</p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={onOpen}
          aria-disabled={!openReady}
          className={cn(buttonClass, openButtonStateClass)}
        >
          <OpenInvitationLabel ready={openReady} />
        </button>
      </div>
      <Kawung />
    </section>
  )
}

/** A band of the kawung batik motif: four petals around a small point, repeated. */
function Kawung() {
  const id = useId()
  return (
    <svg aria-hidden="true" className="h-7 w-full shrink-0 bg-(--theme-accent) text-(--theme-line)">
      <defs>
        <pattern id={id} width="28" height="28" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            <ellipse cx="7" cy="7" rx="9" ry="4.5" transform="rotate(45 7 7)" />
            <ellipse cx="21" cy="7" rx="9" ry="4.5" transform="rotate(-45 21 7)" />
            <ellipse cx="7" cy="21" rx="9" ry="4.5" transform="rotate(-45 7 21)" />
            <ellipse cx="21" cy="21" rx="9" ry="4.5" transform="rotate(45 21 21)" />
            <circle cx="14" cy="14" r="1.5" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

/** A simplified gunungan (the mountain shape that opens a wayang performance). */
function Gunungan({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 70 100" fill="none" className={className}>
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M35 3C40 20 66 36 66 62C66 76 56 84 46 85H24C14 84 4 76 4 62C4 36 30 20 35 3Z" />
        <path d="M35 24V85M35 44C28 42 25 37 25 33M35 44C42 42 45 37 45 33M35 60C24 59 18 52 17 46M35 60C46 59 52 52 53 46M35 74C27 74 20 70 17 65M35 74C43 74 50 70 53 65" />
        <path d="M29 85V97M41 85V97M20 97H50" />
      </g>
    </svg>
  )
}

function Divider() {
  return (
    <p aria-hidden="true" className="font-serif text-4xl text-(--theme-accent)">
      &amp;
    </p>
  )
}

function Partner({ partner, photo }: PartnerProps) {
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
          className="sogan-gate h-56 w-40 object-cover"
        />
      ) : null}
      <h2 className="w-full font-serif text-2xl text-balance wrap-anywhere">{partner.fullName}</h2>
      {partner.parents ? (
        <p className="text-sm text-pretty text-(--theme-muted)">{partner.parents}</p>
      ) : null}
      {partner.bio ? <p className="text-pretty whitespace-pre-line">{partner.bio}</p> : null}
    </div>
  )
}

function EventCard({ event }: { event: InvitationContent['events'][number] }) {
  return (
    <article className="border border-(--theme-line) bg-(--theme-surface)">
      <Kawung />
      <div className="space-y-2 px-5 py-6">
        <h3 className="font-serif text-2xl">{event.name}</h3>
        <p className="font-semibold text-(--theme-accent)">{formatEventDate(event)}</p>
        <p className="tabular-nums">{formatEventTime(event)}</p>
        <p className="pt-2 font-medium">{event.venueName}</p>
        <p className="text-sm text-pretty text-(--theme-muted)">{event.address}</p>
        {event.mapUrl ? (
          <a
            href={event.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonClass, 'h-11 px-5 text-sm mt-3')}
          >
            Lihat lokasi
          </a>
        ) : null}
      </div>
    </article>
  )
}

function Section({ eyebrow, title, description, children }: SectionProps) {
  return (
    <section className="space-y-8 text-center">
      <div className="space-y-2">
        <Gunungan className="mx-auto h-12 w-8 text-(--theme-accent)" />
        <p className="text-xs font-semibold tracking-[0.25em] text-(--theme-accent) uppercase">
          {eyebrow}
        </p>
        <h2 className="font-serif text-3xl text-balance">{title}</h2>
        {description ? <p className="text-pretty text-(--theme-muted)">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}
