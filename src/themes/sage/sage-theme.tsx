// Theme "sage": a botanical garden with arches and leaf sprigs. Reads content only; never fetches or mutates.
import { cn } from 'cn'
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
const NO_SCRIPT_STYLE = noScriptStyle('theme-sage')

const buttonClass =
  'inline-flex h-12 shrink-0 items-center justify-center gap-2 bg-(--theme-accent) px-8 font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg) rounded-full'

export function SageTheme({ content, media, guest, slots }: ThemeProps) {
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
      className={`theme-sage min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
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
        className="mx-auto flex max-w-xl flex-col gap-20 px-6 pt-14 pb-28 break-words outline-none"
      >
        <h1 className="sr-only">Undangan pernikahan {coupleNames}</h1>

        <div className="space-y-10">
          {content.words?.opening ? (
            <div className="space-y-4 text-center">
              <Sprig className="mx-auto h-8 w-28 text-(--theme-accent)" />
              <p className="font-serif text-lg leading-relaxed text-pretty whitespace-pre-line italic">
                {content.words.opening}
              </p>
            </div>
          ) : null}
          <section
            aria-label="Mempelai"
            className="grid gap-10 text-center sm:grid-cols-2 sm:gap-5"
          >
            <Partner partner={first} photo={mediaFor(media, first.photo?.mediaId)} />
            <Partner partner={second} photo={mediaFor(media, second.photo?.mediaId)} />
          </section>
        </div>

        {content.countdown.enabled && mainEvent ? (
          <Section eyebrow="Sebentar lagi" title="Hitung Mundur">
            <Countdown target={getEventStart(mainEvent)} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          <Section eyebrow="Waktu dan tempat" title="Hari Bahagia">
            <div className="space-y-5">
              {content.events.map((event, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <EventCard key={index} event={event} />
              ))}
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section eyebrow="Bertumbuh bersama" title="Cerita Kami">
            <ol className="ml-2 space-y-8 border-l border-(--theme-accent) text-left">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="relative space-y-1 pl-7">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-2 size-4 rotate-45 rounded-tl-full rounded-br-full bg-(--theme-accent)"
                  />
                  {item.date ? <p className="text-sm text-(--theme-muted)">{item.date}</p> : null}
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
          <Section eyebrow="Potret" title="Galeri">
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
          <Section eyebrow="Sampai jumpa" title="Terima Kasih">
            <p className="text-lg leading-relaxed text-pretty whitespace-pre-line font-serif italic">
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
        'fixed inset-0 z-50 flex flex-col overflow-y-auto bg-(--theme-bg) break-words ease-in motion-reduce:transition-none p-3 transition-[opacity,translate] duration-700',
        leaving && '-translate-y-10 opacity-0',
      )}
    >
      <div className="relative flex flex-1 flex-col items-center justify-center-safe gap-4 rounded-t-[10rem] rounded-b-3xl border border-(--theme-line) bg-(--theme-surface) px-5 py-6 text-center">
        <Sprig className="h-8 w-28 shrink-0 text-(--theme-accent)" />
        <p className="text-sm text-(--theme-muted)">
          {content.cover.title || 'Undangan Pernikahan'}
        </p>
        {photo ? (
          <img
            src={photo.url}
            alt={photo.alt}
            width={photo.width || undefined}
            height={photo.height || undefined}
            fetchPriority="high"
            className="h-[25svh] max-h-72 min-h-28 w-44 shrink-0 rounded-t-full rounded-b-xl object-cover sm:w-52"
          />
        ) : null}
        <h1
          className={cn(
            'w-full font-serif text-balance italic wrap-anywhere sm:text-5xl',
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
        {mainEvent ? <p className="text-sm font-medium">{formatEventDate(mainEvent)}</p> : null}
        {guestName ? (
          <div>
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
    </section>
  )
}

/** A horizontal leaf sprig: one stem, mirrored leaves. */
function Sprig({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 32" className={className}>
      <path d="M6 16H114" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <g fill="currentColor">
        {[22, 40, 58].map((x) => (
          <g key={x}>
            <path d={`M${x} 16q2-12 18-13q-3 12-18 13Z`} />
            <path d={`M${x} 16q2 12 18 13q-3-12-18-13Z`} opacity="0.65" />
          </g>
        ))}
      </g>
    </svg>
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
          className="aspect-3/4 w-48 rounded-t-full rounded-b-2xl border-4 border-(--theme-surface) object-cover sm:w-full"
        />
      ) : null}
      <h2 className="w-full font-serif text-2xl text-balance italic wrap-anywhere">
        {partner.fullName}
      </h2>
      {partner.parents ? (
        <p className="text-sm text-pretty text-(--theme-muted)">{partner.parents}</p>
      ) : null}
      {partner.bio ? <p className="text-pretty whitespace-pre-line">{partner.bio}</p> : null}
    </div>
  )
}

function EventCard({ event }: { event: InvitationContent['events'][number] }) {
  return (
    <article className="space-y-2 rounded-t-[8rem] rounded-b-3xl border border-(--theme-line) bg-(--theme-surface) px-5 pt-10 pb-7">
      <Sprig className="mx-auto h-6 w-20 text-(--theme-accent)" />
      <h3 className="font-serif text-2xl italic">{event.name}</h3>
      <p className="font-medium">{formatEventDate(event)}</p>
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
    </article>
  )
}

function Section({ eyebrow, title, description, children }: SectionProps) {
  return (
    <section className="space-y-8 text-center">
      <div className="space-y-2">
        <p className="text-sm text-(--theme-muted)">{eyebrow}</p>
        <h2 className="font-serif text-4xl text-balance italic">{title}</h2>
        <Sprig className="mx-auto h-6 w-24 text-(--theme-accent)" />
        {description ? <p className="text-pretty text-(--theme-muted)">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}
