// Theme "elegant" (M11): formal and elegant, for the couple or the parents. Same content
// contract and opening behaviour as "classic"; only the presentation differs. Reads content
// only; never fetches or mutates.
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
const NO_SCRIPT_STYLE = noScriptStyle('theme-elegant')

const buttonClass =
  'inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-(--theme-accent) px-8 font-medium tracking-wide text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg)'

export function ElegantTheme({ content, media, guest, slots }: ThemeProps) {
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

  return (
    <div
      className={`theme-elegant min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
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
        className="mx-auto flex max-w-xl flex-col gap-20 px-6 pt-16 pb-28 break-words outline-none"
      >
        <h1 className="sr-only">Undangan pernikahan {coupleNames}</h1>

        {/* The opening leads straight into the couple it introduces. */}
        <div className="space-y-8">
          {content.words?.opening ? (
            <div className="space-y-6 text-center">
              <Ornament />
              <p className="font-serif text-lg leading-relaxed text-pretty whitespace-pre-line">
                {content.words.opening}
              </p>
            </div>
          ) : null}
          {/* The opening already has its ornament. */}
          <CoupleSection content={content} media={media} ornament={!content.words?.opening} />
        </div>

        {content.countdown.enabled && mainEvent ? (
          <Section eyebrow="Menghitung hari" title="Menuju Hari Bahagia">
            <Countdown target={getEventStart(mainEvent)} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          <Section eyebrow="Waktu & tempat" title="Rangkaian Acara">
            <div className="space-y-4">
              {content.events.map((event, index) => (
                <article
                  // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                  key={index}
                  // A thin double frame, like printed invitation cards.
                  className="space-y-2 border border-(--theme-accent)/50 p-1"
                >
                  <div className="space-y-2 border border-(--theme-accent)/25 bg-(--theme-surface) px-5 py-6 text-center">
                    <h3 className="font-serif text-2xl break-words">{event.name}</h3>
                    <p className="text-sm tracking-[0.2em] text-(--theme-accent) uppercase">
                      {formatEventDate(event)}
                    </p>
                    <p className="tabular-nums">{formatEventTime(event)}</p>
                    <p className="pt-2 font-medium break-words">{event.venueName}</p>
                    <p className="text-sm text-pretty break-words text-(--theme-muted)">
                      {event.address}
                    </p>
                    {event.mapUrl ? (
                      <a
                        href={event.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${buttonClass} mt-3 h-11 px-5 text-sm`}
                      >
                        <MapPin className="size-4" aria-hidden="true" />
                        Lihat lokasi
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section eyebrow="Perjalanan kami" title="Kisah Cinta">
            <ol className="space-y-8">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="space-y-1 text-center">
                  {item.date ? (
                    <p className="text-xs tracking-[0.25em] text-(--theme-accent) uppercase">
                      {item.date}
                    </p>
                  ) : null}
                  <h3 className="font-serif text-xl break-words">{item.title}</h3>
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
            description="Doa restu Anda merupakan hadiah terindah bagi kami. Bila ingin memberi tanda kasih, dapat melalui:"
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
          <Section eyebrow="Doa restu" title="Ucapan & Doa">
            {slots.wishes}
          </Section>
        ) : null}

        {content.closing.enabled && content.closing.message ? (
          <Section eyebrow="Terima kasih" title="Atas Doa dan Kehadiran Anda">
            <p className="font-serif text-lg leading-relaxed text-pretty break-words whitespace-pre-line">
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

/** A thin gold line with a small diamond in the middle. */
function Ornament() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-3 text-(--theme-accent)"
    >
      <span className="h-px w-16 bg-current opacity-60" />
      <span className="size-1.5 rotate-45 bg-current" />
      <span className="h-px w-16 bg-current opacity-60" />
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
 * Full-screen opening card inside a double gold frame. Names and the photo render on the server
 * (LCP); the slide is ~0.8 s, skippable with a second tap, skipped with reduced motion.
 */
function Cover({ content, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
  const mainEvent = getMainEvent(content.events)
  // Before hydration a tap does nothing: say so instead of ignoring the guest.
  const openReady = useIsHydrated()
  const [first, second] = content.couple.partners
  const name = (partner: typeof first) => partner.nickname || partner.fullName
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
      className={`fixed inset-0 z-50 flex flex-col overflow-y-auto bg-(--theme-bg) p-3 transition-[opacity,translate] duration-800 ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:transition-none ${
        leaving ? '-translate-y-full opacity-0' : ''
      }`}
    >
      {/*
        Frames fill the screen with column flex (no height arithmetic); on the main axis they
        also grow with their content on short screens, so both frames stay around it.
      */}
      <div className="flex flex-1 flex-col border border-(--theme-accent)/50 p-1.5">
        <div className="flex flex-1 flex-col items-center justify-center-safe gap-6 border border-(--theme-accent)/25 px-6 py-10 text-center break-words">
          {content.cover.title ? (
            <p className="text-xs tracking-[0.3em] text-(--theme-accent) uppercase">
              {content.cover.title}
            </p>
          ) : null}
          {photo ? (
            <img
              src={photo.url}
              alt={photo.alt}
              width={photo.width || undefined}
              height={photo.height || undefined}
              fetchPriority="high"
              className="aspect-3/4 max-h-[32svh] w-36 shrink-0 rounded-t-full object-cover ring-1 ring-(--theme-accent) ring-offset-4 ring-offset-(--theme-bg) sm:w-48"
            />
          ) : null}
          <h1 className="space-y-1 font-serif text-4xl leading-tight text-balance break-words sm:text-5xl">
            <span className="block">{name(first)}</span>
            <span aria-hidden="true" className="block text-2xl text-(--theme-accent)">
              &amp;
            </span>
            <span className="sr-only"> dan </span>
            <span className="block">{name(second)}</span>
          </h1>
          {mainEvent ? (
            <p className="text-sm tracking-[0.2em] text-(--theme-muted) uppercase">
              {formatEventDate(mainEvent)}
            </p>
          ) : null}
          <Ornament />
          {guestName ? (
            <div className="space-y-1">
              <p className="text-sm text-(--theme-muted)">Kepada Yth.</p>
              <p className="font-serif text-xl break-words">{guestName}</p>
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
      </div>
    </section>
  )
}

function CoupleSection({
  content,
  media,
  ornament,
}: Pick<ThemeProps, 'content' | 'media'> & { ornament: boolean }) {
  const [first, second] = content.couple.partners
  const withPhotos = Boolean(first.photo || second.photo)
  return (
    <section aria-label="Mempelai" className="space-y-10 text-center">
      {ornament ? <Ornament /> : null}
      <div className="grid gap-10 sm:grid-cols-[1fr_auto_1fr] sm:items-start sm:gap-6">
        <Partner partner={first} photo={mediaFor(media, first.photo?.mediaId)} />
        <p
          aria-hidden="true"
          className={`font-serif text-4xl text-(--theme-accent) ${withPhotos ? 'sm:pt-32' : 'sm:pt-1'}`}
        >
          &amp;
        </p>
        <Partner partner={second} photo={mediaFor(media, second.photo?.mediaId)} />
      </div>
    </section>
  )
}

function Partner({
  partner,
  photo,
}: {
  partner: InvitationContent['couple']['partners'][number]
  photo: ResolvedMedia | undefined
}) {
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
          className="aspect-3/4 w-36 rounded-t-full object-cover ring-1 ring-(--theme-accent) ring-offset-4 ring-offset-(--theme-bg)"
        />
      ) : null}
      <h2 className="font-serif text-2xl text-balance break-words">{partner.fullName}</h2>
      {partner.parents ? (
        <p className="text-sm text-pretty text-(--theme-muted)">{partner.parents}</p>
      ) : null}
      {partner.bio ? (
        <p className="text-pretty break-words whitespace-pre-line">{partner.bio}</p>
      ) : null}
    </div>
  )
}

function Section({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-8 text-center">
      <div className="space-y-3">
        <p className="text-xs tracking-[0.3em] text-(--theme-accent) uppercase">{eyebrow}</p>
        <h2 className="font-serif text-3xl text-balance sm:text-4xl">{title}</h2>
        <Ornament />
        {description ? <p className="text-pretty text-(--theme-muted)">{description}</p> : null}
      </div>
      {children}
    </section>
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
    <div className="space-y-2 pt-8">
      {signature.intro ? (
        <p className="whitespace-pre-line text-(--theme-muted)">{signature.intro}</p>
      ) : null}
      <p className="font-serif text-2xl text-balance break-words whitespace-pre-line text-(--theme-accent)">
        {signature.hosts}
      </p>
    </div>
  )
}
