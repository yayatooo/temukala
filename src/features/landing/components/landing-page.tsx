import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Images,
  type LucideIcon,
  MailCheck,
  MessageSquareHeart,
  PenLine,
} from 'lucide-react'
import { type ReactNode, useSyncExternalStore } from 'react'
import { Button } from '@/shared/ui/button'
import { findTheme, themeRegistry } from '@/themes/registry'
import {
  FAQS,
  FEATURES,
  type FeatureIcon,
  HOW_IT_WORKS,
  SHARING_FEATURES,
} from '../landing-content'
import { GuestMessageDemo } from './guest-message-demo'
import { MeetingShapes } from './meeting-shapes'
import { PhoneMockup } from './phone-mockup'
import { PilotContactLink, SiteFooter, SiteHeader, type Visitor } from './site-chrome'

const FEATURE_ICONS: Record<FeatureIcon, LucideIcon> = {
  rsvp: MailCheck,
  wishes: MessageSquareHeart,
  gallery: Images,
  words: PenLine,
}

/**
 * Whether a media query matches. false on the server and during hydration, so content that
 * depends on it appears only in the browser.
 */
function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

const SECTION_TITLE =
  'font-display text-[1.625rem] leading-[1.25] font-semibold tracking-tight text-balance sm:text-4xl'

/** A section with its title on the left and its content, as open rows, on the right. */
function SplitSection({
  id,
  title,
  intro,
  className,
  children,
}: {
  id: string
  title: string
  intro?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-24">
        <div className="space-y-3 lg:sticky lg:top-28 lg:self-start">
          <h2 id={id} className={SECTION_TITLE}>
            {title}
          </h2>
          {intro ? <p className="text-pretty text-muted-foreground">{intro}</p> : null}
        </div>
        {children}
      </div>
    </section>
  )
}

/** The public landing page (M12): what Temukala is, how the pilot works, and the themes. */
export function LandingPage({ visitor }: { visitor: Visitor }) {
  // The official product themes (Yato, 2026-12-11); Classic stays in the catalog only.
  const heroTheme = findTheme('kertas') ?? themeRegistry[0]
  const secondTheme = findTheme('elegant') ?? themeRegistry[1]
  const wide = useMediaQuery('(min-width: 640px)')
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader visitor={visitor} />
      <main>
        <section aria-labelledby="hero-title" className="overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-16 lg:pb-24">
            <div className="space-y-6">
              <p className="font-medium text-muted-foreground">Undangan pernikahan digital</p>
              <h1
                id="hero-title"
                className="font-display text-[2.5rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[4rem]"
              >
                Setiap temu, punya cerita.
              </h1>
              <p className="max-w-[29rem] text-lg leading-relaxed text-pretty text-muted-foreground">
                Buat undangan pernikahanmu, kirim tautan personal ke setiap tamu, lalu pantau
                konfirmasi kehadiran dan ucapan dari satu tempat.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link to="/themes">Jelajahi tema</Link>
                </Button>
                <PilotContactLink />
              </div>
            </div>
            {/* Two live themes on the two meeting forms: what guests will actually see. */}
            <div className="relative mx-auto h-[540px] w-full max-w-md sm:h-[600px]">
              <MeetingShapes className="top-1/2 left-1/2 w-[34rem] -translate-1/2 xl:w-[44rem]" />
              {/* Rendered only on wide screens: a hidden iframe could still load a whole page. */}
              {secondTheme && wide ? (
                <PhoneMockup
                  themeId={secondTheme.id}
                  label={`Contoh undangan tema ${secondTheme.name}`}
                  className="absolute top-0 left-0"
                />
              ) : null}
              {heroTheme ? (
                <PhoneMockup
                  themeId={heroTheme.id}
                  label={`Contoh undangan tema ${heroTheme.name}`}
                  className="mx-auto sm:absolute sm:right-0 sm:bottom-0"
                />
              ) : null}
            </div>
          </div>
        </section>

        <section aria-labelledby="sharing-title" className="bg-card">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-24">
            <div className="space-y-8">
              <h2 id="sharing-title" className={SECTION_TITLE}>
                Setiap tamu disapa dengan namanya
              </h2>
              <ul className="max-w-[34rem] space-y-6">
                {SHARING_FEATURES.map((feature) => (
                  <li key={feature.title} className="space-y-1">
                    <h3 className="font-display text-xl font-semibold">{feature.title}</h3>
                    <p className="leading-relaxed text-pretty text-muted-foreground">
                      {feature.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <GuestMessageDemo />
          </div>
        </section>

        <SplitSection
          id="themes-title"
          title="Pilih tema undanganmu"
          intro="Ganti tema kapan saja; isi undanganmu tetap utuh."
        >
          {/* No mockups here: the hero already shows them, and each one is a whole page. */}
          <ul className="divide-y border-y">
            {themeRegistry.map((theme) => (
              <li key={theme.id}>
                <Link
                  to="/themes/$themeId"
                  params={{ themeId: theme.id }}
                  className="group grid gap-x-8 gap-y-2 rounded-md py-6 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:grid-cols-[10rem_1fr_auto] sm:items-baseline"
                >
                  <h3 className="font-display text-2xl font-semibold">{theme.name}</h3>
                  <p className="leading-relaxed text-pretty text-muted-foreground">
                    {theme.description}
                  </p>
                  <span className="inline-flex items-center gap-2 font-medium text-primary underline-offset-4 group-hover:underline">
                    Lihat demo<span className="sr-only"> tema {theme.name}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </SplitSection>

        <SplitSection id="how-title" title="Cara kerjanya" className="bg-card">
          <ol className="space-y-10">
            {HOW_IT_WORKS.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-x-4">
                <span
                  aria-hidden="true"
                  className="font-display text-2xl font-semibold text-muted-foreground tabular-nums"
                >
                  {index + 1}
                </span>
                <div className="max-w-[34rem] space-y-2">
                  <h3 className="font-display text-2xl font-semibold">{step.title}</h3>
                  <p className="leading-relaxed text-pretty text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </SplitSection>

        <SplitSection id="features-title" title="Semua yang kamu dan tamu butuhkan">
          <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.icon]
              return (
                <li key={feature.title} className="space-y-2">
                  <Icon className="size-5 text-primary" aria-hidden="true" />
                  <h3 className="font-display text-xl font-semibold">{feature.title}</h3>
                  <p className="leading-relaxed text-pretty text-muted-foreground">
                    {feature.body}
                  </p>
                </li>
              )
            })}
          </ul>
        </SplitSection>

        <SplitSection id="faq-title" title="Pertanyaan umum" className="bg-card">
          <div className="divide-y border-y">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="text-xl text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[38rem] pb-6 leading-relaxed text-pretty text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </SplitSection>

        <section aria-labelledby="cta-title" className="px-4 py-16 sm:px-6 lg:py-24">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-primary px-6 pt-12 pb-48 text-primary-foreground sm:px-12 md:py-20">
            <MeetingShapes
              className="right-[-4rem] bottom-[-6rem] w-80 md:bottom-[-5rem] md:w-[26rem]"
              firstClassName="fill-(--brand-pale-blue-gray)"
            />
            <div className="relative max-w-md space-y-6">
              <h2 id="cta-title" className={SECTION_TITLE}>
                Siap membuat undanganmu?
              </h2>
              <p className="leading-relaxed text-pretty">
                Lihat tema yang tersedia dan bayangkan undanganmu di dalamnya.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" variant="secondary">
                  <Link to="/themes">Jelajahi tema</Link>
                </Button>
                <PilotContactLink className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" />
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
