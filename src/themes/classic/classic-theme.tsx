// Theme "classic" (provisional, M3): structure and behaviour are final for M3, the visual
// design will be replaced by the Figma design. Reads content only; never fetches or mutates.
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
const NO_SCRIPT_STYLE = noScriptStyle('theme-classic')

export function ClassicTheme({ content, media, guest, slots }: ThemeProps) {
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
      className={`theme-classic min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
    >
      <noscript>
        <style>{NO_SCRIPT_STYLE}</style>
      </noscript>

      {cover !== 'gone' ? (
        <Cover
          content={content}
          coupleNames={coupleNames}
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
            <p className="text-center text-pretty whitespace-pre-line">{content.words.opening}</p>
          ) : null}
          <CoupleSection content={content} media={media} />
        </div>

        {content.countdown.enabled && mainEvent ? (
          <Section title="Menuju hari bahagia">
            <Countdown target={getEventStart(mainEvent)} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          <Section title="Waktu & tempat">
            <div className="space-y-4">
              {content.events.map((event, index) => (
                <article
                  // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                  key={index}
                  className="space-y-2 rounded-2xl bg-(--theme-surface) p-6 text-center ring-1 ring-(--theme-line)"
                >
                  <h3 className="font-display text-xl font-semibold break-words">{event.name}</h3>
                  <p>{formatEventDate(event)}</p>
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
                      className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-(--theme-accent) px-5 text-sm font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2"
                    >
                      <MapPin className="size-4" aria-hidden="true" />
                      Lihat lokasi
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          </Section>
        ) : null}

        {content.loveStory.enabled && content.loveStory.items.length > 0 ? (
          <Section title="Cerita kami">
            <ol className="space-y-6 border-l border-(--theme-line) pl-6 text-left">
              {content.loveStory.items.map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only list, never reordered here
                <li key={index} className="space-y-1">
                  {item.date ? (
                    <p className="text-sm font-medium text-(--theme-accent)">{item.date}</p>
                  ) : null}
                  <h3 className="font-display text-lg font-semibold break-words">{item.title}</h3>
                  <p className="text-pretty whitespace-pre-line text-(--theme-muted)">
                    {item.story}
                  </p>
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

        {content.gift.enabled && content.gift.accounts.length > 0 ? (
          <Section
            title="Tanda kasih"
            description="Doa restu Anda adalah karunia bagi kami. Bila ingin memberi tanda kasih, dapat melalui:"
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
          <Section title="Konfirmasi kehadiran">{slots.rsvp}</Section>
        ) : null}

        {content.rsvp.enabled && content.rsvp.showWishes && slots?.wishes ? (
          <Section title="Ucapan & doa">{slots.wishes}</Section>
        ) : null}

        {content.closing.enabled && content.closing.message ? (
          <Section title="Terima kasih">
            <p className="text-pretty whitespace-pre-line text-(--theme-muted)">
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
  coupleNames: string
  photo: ResolvedMedia | undefined
  guestName: string | undefined
  leaving: boolean
  onOpen: () => void
  onLeft: () => void
}

/**
 * Full-screen opening card. Names and the photo render on the server (LCP); the opening
 * slide is ~0.8 s, can be skipped with a second tap, and is skipped with reduced motion.
 */
function Cover({ content, coupleNames, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
  const mainEvent = getMainEvent(content.events)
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
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center-safe gap-6 overflow-y-auto break-words bg-(--theme-bg) px-6 py-10 text-center transition-[opacity,translate] duration-800 ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:transition-none ${
        leaving ? '-translate-y-full opacity-0' : ''
      }`}
    >
      {photo ? (
        <img
          src={photo.url}
          alt={photo.alt}
          width={photo.width || undefined}
          height={photo.height || undefined}
          fetchPriority="high"
          className="aspect-4/5 max-h-[34svh] w-40 shrink-0 rounded-tl-[5rem] rounded-br-[5rem] object-cover sm:w-56"
        />
      ) : null}
      <div className="space-y-2">
        {content.cover.title ? (
          <p className="text-sm tracking-wide text-(--theme-muted)">{content.cover.title}</p>
        ) : null}
        <h1 className="font-display text-4xl leading-tight font-semibold text-balance break-words sm:text-5xl">
          {coupleNames}
        </h1>
        {mainEvent ? <p className="text-(--theme-muted)">{formatEventDate(mainEvent)}</p> : null}
      </div>
      {guestName ? (
        <div className="space-y-1">
          <p className="text-sm text-(--theme-muted)">Kepada Yth.</p>
          <p className="font-display text-xl font-semibold break-words">{guestName}</p>
        </div>
      ) : null}
      <button
        type="button"
        onClick={onOpen}
        aria-disabled={!openReady}
        className={cn(
          'inline-flex h-12 shrink-0 items-center rounded-full bg-(--theme-accent) px-8 font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg)',
          openButtonStateClass,
        )}
      >
        <OpenInvitationLabel ready={openReady} />
      </button>
    </section>
  )
}

function CoupleSection({ content, media }: Pick<ThemeProps, 'content' | 'media'>) {
  const [first, second] = content.couple.partners
  return (
    <section aria-label="Mempelai" className="grid gap-10 text-center">
      <Partner partner={first} photo={mediaFor(media, first.photo?.mediaId)} />
      <p aria-hidden="true" className="font-display text-4xl text-(--theme-accent)">
        &amp;
      </p>
      <Partner partner={second} photo={mediaFor(media, second.photo?.mediaId)} />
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
          className="aspect-4/5 w-40 rounded-tl-[4rem] rounded-br-[4rem] object-cover"
        />
      ) : null}
      <h2 className="font-display text-2xl font-semibold text-balance break-words">
        {partner.fullName}
      </h2>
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
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-6 text-center">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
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
    <div className="space-y-1 pt-6">
      {signature.intro ? (
        <p className="whitespace-pre-line text-(--theme-muted)">{signature.intro}</p>
      ) : null}
      <p className="font-display text-2xl font-semibold text-balance break-words whitespace-pre-line">
        {signature.hosts}
      </p>
    </div>
  )
}
