// Theme "classic" (provisional, M3): structure and behaviour are final for M3, the visual
// design will be replaced by the Figma design. Reads content only; never fetches or mutates.
import { MapPin } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import type { InvitationContent } from '@/features/content/content.schema'
import { formatEventDate, formatEventTime, getEventStart } from '@/features/content/event-time'
import { Countdown } from '../shared/countdown'
import { Gallery } from '../shared/gallery'
import { GiftCard } from '../shared/gift-card'
import { MusicPlayer } from '../shared/music-player'
import type { ResolvedMedia, ThemeProps } from '../types'

type CoverState = 'shown' | 'leaving' | 'gone'

export function ClassicTheme({ content, media, guest, slots }: ThemeProps) {
  const [cover, setCover] = useState<CoverState>('shown')
  const audioRef = useRef<HTMLAudioElement>(null)
  const [first, second] = content.couple.partners
  const coupleNames = `${first.nickname || first.fullName} & ${second.nickname || second.fullName}`
  const mainEvent = content.events[0]
  const music = content.music.enabled ? mediaFor(media, content.music.track?.mediaId) : undefined

  function openInvitation() {
    // Started from the click: browsers allow audio after a user gesture. If refused, the
    // floating control still lets the guest start it.
    if (music) audioRef.current?.play().catch(() => undefined)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setCover(reduceMotion ? 'gone' : 'leaving')
  }

  return (
    <div
      className={`theme-classic min-h-svh font-sans ${cover === 'gone' ? '' : 'h-svh overflow-hidden'}`}
    >
      {cover !== 'gone' ? (
        <Cover
          content={content}
          coupleNames={coupleNames}
          photo={mediaFor(media, content.cover.photo?.mediaId)}
          guestName={guest?.displayName}
          leaving={cover === 'leaving'}
          onOpen={openInvitation}
          onLeft={() => setCover('gone')}
        />
      ) : null}

      <main
        className="mx-auto flex max-w-xl flex-col gap-20 px-6 pt-16 pb-28"
        aria-hidden={cover !== 'gone'}
      >
        <CoupleSection content={content} media={media} />

        {content.countdown.enabled && mainEvent ? (
          <Section title="Menuju hari bahagia">
            <Countdown target={getEventStart(mainEvent)} />
          </Section>
        ) : null}

        {content.events.length > 0 ? (
          <Section title="Waktu & tempat">
            <div className="space-y-4">
              {content.events.map((event) => (
                <article
                  key={`${event.name}-${event.date}-${event.startTime}`}
                  className="space-y-2 rounded-2xl bg-(--theme-surface) p-6 text-center ring-1 ring-(--theme-line)"
                >
                  <h3 className="font-display text-xl font-semibold">{event.name}</h3>
                  <p>{formatEventDate(event)}</p>
                  <p className="tabular-nums">{formatEventTime(event)}</p>
                  <p className="pt-2 font-medium">{event.venueName}</p>
                  <p className="text-sm text-pretty text-(--theme-muted)">{event.address}</p>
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
              {content.loveStory.items.map((item) => (
                <li key={`${item.date}-${item.title}`} className="space-y-1">
                  {item.date ? (
                    <p className="text-sm font-medium text-(--theme-accent)">{item.date}</p>
                  ) : null}
                  <h3 className="font-display text-lg font-semibold">{item.title}</h3>
                  <p className="text-pretty text-(--theme-muted)">{item.story}</p>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {content.gallery.enabled ? (
          <Section title="Galeri">
            <Gallery
              photos={content.gallery.photos
                .map((photo) => mediaFor(media, photo.mediaId))
                .filter((photo) => photo !== undefined)}
            />
          </Section>
        ) : null}

        {content.gift.enabled && content.gift.accounts.length > 0 ? (
          <Section
            title="Tanda kasih"
            description="Doa restu Anda adalah karunia bagi kami. Bila ingin memberi tanda kasih, dapat melalui:"
          >
            <div className="space-y-3">
              {content.gift.accounts.map((account) => (
                <GiftCard key={`${account.bankName}-${account.accountNumber}`} {...account} />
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
            <p className="text-pretty text-(--theme-muted)">{content.closing.message}</p>
            <p className="pt-6 font-display text-2xl font-semibold">{coupleNames}</p>
          </Section>
        ) : null}

        <footer className="text-center text-xs text-(--theme-muted)">Dibuat dengan Temukala</footer>
      </main>

      {music ? <MusicPlayer src={music.url} audioRef={audioRef} /> : null}
    </div>
  )
}

function mediaFor(media: ThemeProps['media'], mediaId: string | undefined) {
  return mediaId ? media[mediaId] : undefined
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
 * Full-screen opening card. Names and the photo render on the server (LCP), the opening
 * slide is ~0.8 s and skipped entirely with reduced motion.
 */
function Cover({ content, coupleNames, photo, guestName, leaving, onOpen, onLeft }: CoverProps) {
  const mainEvent = content.events[0]
  return (
    <section
      aria-label="Sampul undangan"
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && leaving) onLeft()
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-(--theme-bg) px-6 text-center transition-[opacity,translate] duration-800 ease-[cubic-bezier(0.4,0,1,1)] ${
        leaving ? '-translate-y-full opacity-0' : ''
      }`}
    >
      {photo ? (
        <img
          src={photo.url}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          fetchPriority="high"
          className="aspect-4/5 w-48 rounded-tl-[5rem] rounded-br-[5rem] object-cover sm:w-56"
        />
      ) : null}
      <div className="space-y-2">
        {content.cover.title ? (
          <p className="text-sm tracking-wide text-(--theme-muted)">{content.cover.title}</p>
        ) : null}
        <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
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
        disabled={leaving}
        className="inline-flex h-12 items-center rounded-full bg-(--theme-accent) px-8 font-medium text-(--theme-on-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--theme-fg) focus-visible:ring-offset-2"
      >
        Buka Undangan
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
          width={photo.width}
          height={photo.height}
          loading="lazy"
          decoding="async"
          className="aspect-4/5 w-40 rounded-tl-[4rem] rounded-br-[4rem] object-cover"
        />
      ) : null}
      <h2 className="font-display text-2xl font-semibold text-balance">{partner.fullName}</h2>
      {partner.parents ? (
        <p className="text-sm text-pretty text-(--theme-muted)">{partner.parents}</p>
      ) : null}
      {partner.bio ? <p className="text-pretty">{partner.bio}</p> : null}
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
