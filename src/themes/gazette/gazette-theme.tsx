// Theme "gazette": the wedding told as a newspaper front page. Reads content only; never fetches or mutates.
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
const NO_SCRIPT_STYLE = noScriptStyle('theme-gazette')

const buttonClass =
  'inline-flex h-12 shrink-0 items-center justify-center gap-2 bg-(--theme-accent) px-8 font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg) rounded-none uppercase tracking-widest'

export function GazetteTheme({ content, media, guest, slots }: ThemeProps) {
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
      className={`theme-gazette min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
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
        className="mx-auto flex max-w-xl flex-col gap-14 px-5 pt-14 pb-28 break-words outline-none"
      >
        <h1 className="sr-only">Undangan pernikahan {coupleNames}</h1>

        <div className="space-y-10">
          {content.words?.opening ? (
            <p className="gazette-lead border-y-4 border-double border-(--theme-fg) py-5 font-serif text-lg leading-relaxed whitespace-pre-line">
              {content.words.opening}
            </p>
          ) : null}
          <section aria-label="Mempelai" className="space-y-4">
            <p className="border-b border-(--theme-fg) pb-1 text-xs font-bold tracking-[0.2em] uppercase">
              Tokoh utama
            </p>
            <div className="grid gap-8 sm:grid-cols-2 sm:gap-5">
              <Partner partner={first} photo={mediaFor(media, first.photo?.mediaId)} />
              <Partner partner={second} photo={mediaFor(media, second.photo?.mediaId)} />
            </div>
          </section>
        </div>

        {content.countdown.enabled && mainEvent ? (
          <Section eyebrow="Edisi berikutnya" title="Menuju Hari H">
            <Countdown target={getEventStart(mainEvent)} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          <Section eyebrow="Agenda" title="Jadwal Acara">
            <div className="space-y-5">
              {content.events.map((event, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <EventCard key={index} event={event} />
              ))}
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section eyebrow="Liputan khusus" title="Kisah Kami">
            <ol className="divide-y divide-(--theme-muted)">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="space-y-1 py-5 first:pt-0">
                  <p className="text-xs font-bold tracking-[0.2em] text-(--theme-muted) uppercase">
                    Bab {index + 1}
                    {item.date ? ` · ${item.date}` : ''}
                  </p>
                  <h3 className="font-serif text-2xl font-bold">{item.title}</h3>
                  <p className="font-serif text-pretty whitespace-pre-line">{item.story}</p>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {galleryPhotos.length > 0 ? (
          <Section eyebrow="Rubrik foto" title="Galeri">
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
          <Section eyebrow="Surat pembaca" title="Ucapan dan Doa">
            {slots.wishes}
          </Section>
        ) : null}

        {content.closing.enabled && content.closing.message ? (
          <Section eyebrow="Penutup" title="Terima Kasih">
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
  // Uppercase black serif is wide: from 10 letters a word no longer fits a 360px cover.
  const hasLongName = hasLongWord([name(first), name(second)], 9)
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
        'fixed inset-0 z-50 flex flex-col overflow-y-auto bg-(--theme-bg) break-words ease-in motion-reduce:transition-none p-3 transition-[opacity,translate] duration-800',
        leaving && '-translate-x-full opacity-0',
      )}
    >
      <div className="flex flex-1 flex-col items-center justify-center-safe gap-3 border border-(--theme-fg) px-4 py-4 text-center">
        <div className="w-full border-b-4 border-double border-(--theme-fg) pb-2">
          <p className="font-serif text-2xl font-black tracking-tight uppercase">Kabar Bahagia</p>
          <p className="text-xs tracking-widest uppercase">Edisi pernikahan</p>
        </div>
        {mainEvent ? (
          <p className="w-full border-b border-(--theme-fg) pb-2 text-xs font-semibold uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
        <h1
          className={cn(
            'w-full font-serif font-black text-balance uppercase wrap-anywhere',
            hasLongName
              ? 'text-[clamp(1.25rem,7vw,2.25rem)] sm:text-5xl md:text-6xl'
              : 'text-4xl sm:text-6xl',
            'leading-none',
          )}
        >
          <span className="block">{name(first)}</span>
          <span aria-hidden="true" className="block text-xl font-normal italic">
            &amp;
          </span>
          <span className="sr-only"> dan </span>
          <span className="block">{name(second)}</span>
        </h1>
        <p className="font-serif text-sm italic">{content.cover.title || 'Resmi akan menikah'}</p>
        {photo ? (
          <img
            src={photo.url}
            alt={photo.alt}
            width={photo.width || undefined}
            height={photo.height || undefined}
            fetchPriority="high"
            className="gazette-photo h-[25svh] max-h-80 min-h-24 w-full max-w-md shrink-0 object-cover"
          />
        ) : null}
        {guestName ? (
          <div className="w-full border-y border-(--theme-fg) py-2">
            <p className="text-xs text-(--theme-muted)">Kepada Yth.</p>
            <p className="font-serif text-xl font-bold">{guestName}</p>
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

function Partner({ partner, photo }: PartnerProps) {
  return (
    <div className="space-y-2">
      {photo ? (
        <img
          src={photo.url}
          alt={photo.alt}
          width={photo.width || undefined}
          height={photo.height || undefined}
          loading="lazy"
          decoding="async"
          className="gazette-photo aspect-4/5 w-full border border-(--theme-fg) object-cover"
        />
      ) : null}
      <h2 className="w-full border-b border-(--theme-fg) pb-2 font-serif text-2xl font-bold text-balance wrap-anywhere">
        {partner.fullName}
      </h2>
      {partner.parents ? (
        <p className="text-sm text-pretty text-(--theme-muted)">{partner.parents}</p>
      ) : null}
      {partner.bio ? (
        <p className="font-serif text-pretty whitespace-pre-line">{partner.bio}</p>
      ) : null}
    </div>
  )
}

function EventCard({ event }: { event: InvitationContent['events'][number] }) {
  return (
    <article className="space-y-2 border border-(--theme-fg) bg-(--theme-surface) p-5">
      <h3 className="border-b-4 border-double border-(--theme-fg) pb-2 font-serif text-2xl font-black uppercase">
        {event.name}
      </h3>
      <p className="font-serif text-lg font-bold">{formatEventDate(event)}</p>
      <p className="tabular-nums">{formatEventTime(event)}</p>
      <p className="pt-2 font-semibold">{event.venueName}</p>
      <p className="text-sm text-pretty text-(--theme-muted)">{event.address}</p>
      {event.mapUrl ? (
        <a
          href={event.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonClass, 'h-11 px-5 text-sm mt-3 w-full')}
        >
          Lihat lokasi
        </a>
      ) : null}
    </article>
  )
}

function Section({ eyebrow, title, description, children }: SectionProps) {
  return (
    <section className="space-y-6">
      <div className="border-t-4 border-double border-(--theme-fg) pt-3">
        <p className="text-xs font-bold tracking-[0.2em] text-(--theme-muted) uppercase">
          {eyebrow}
        </p>
        <h2 className="font-serif text-3xl font-black text-balance">{title}</h2>
        {description ? (
          <p className="pt-2 text-pretty text-(--theme-muted)">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}
