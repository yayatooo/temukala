import { Link } from '@tanstack/react-router'
import {
  Images,
  Link2,
  type LucideIcon,
  MailCheck,
  MessageSquareHeart,
  PenLine,
  Send,
} from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { Button } from '@/shared/ui/button'
import { findTheme, themeRegistry } from '@/themes/registry'
import { FAQS, FEATURES, type FeatureIcon, HOW_IT_WORKS } from '../landing-content'
import { PhoneMockup } from './phone-mockup'
import { PilotContactLink, SiteFooter, SiteHeader, type Visitor } from './site-chrome'
import { ThemeCard } from './theme-card'

const FEATURE_ICONS: Record<FeatureIcon, LucideIcon> = {
  link: Link2,
  share: Send,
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
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20"
        >
          <div className="space-y-6 text-center lg:text-left">
            <p className="text-sm font-medium tracking-wide text-primary">
              Undangan pernikahan digital
            </p>
            <h1
              id="hero-title"
              className="font-display text-[2.5rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[4rem]"
            >
              Setiap temu, punya cerita.
            </h1>
            <p className="mx-auto max-w-xl text-lg text-pretty text-muted-foreground lg:mx-0">
              Buat undangan pernikahanmu, kirim tautan personal ke setiap tamu, lalu pantau
              konfirmasi kehadiran dan ucapan dari satu tempat.
            </p>
            <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
              <Button asChild size="lg">
                <Link to="/themes">Jelajahi tema</Link>
              </Button>
              <PilotContactLink />
            </div>
          </div>
          {/* Two live themes, one in front: what guests will actually see. */}
          <div className="relative mx-auto flex h-[540px] w-full max-w-md items-center justify-center">
            {/* Rendered only on wide screens: a hidden iframe could still load a whole page. */}
            {secondTheme && wide ? (
              <PhoneMockup
                themeId={secondTheme.id}
                label={`Contoh undangan tema ${secondTheme.name}`}
                className="absolute top-6 right-0 scale-90 rotate-3 opacity-90 motion-reduce:rotate-0"
              />
            ) : null}
            {heroTheme ? (
              <PhoneMockup
                themeId={heroTheme.id}
                label={`Contoh undangan tema ${heroTheme.name}`}
                className="relative sm:-translate-x-12"
              />
            ) : null}
          </div>
        </section>

        <section aria-labelledby="how-title" className="bg-card py-20">
          <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
            <h2
              id="how-title"
              className="text-center font-display text-[1.625rem] leading-[1.25] font-semibold tracking-tight sm:text-4xl"
            >
              Cara kerjanya
            </h2>
            <ol className="grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step.title} className="space-y-3 rounded-2xl bg-background p-6">
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground"
                  >
                    {index + 1}
                  </span>
                  <h3 className="font-display text-xl font-semibold">{step.title}</h3>
                  <p className="text-pretty text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="features-title" className="py-20">
          <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
            <h2
              id="features-title"
              className="text-center font-display text-[1.625rem] leading-[1.25] font-semibold tracking-tight sm:text-4xl"
            >
              Semua yang kamu dan tamu butuhkan
            </h2>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = FEATURE_ICONS[feature.icon]
                return (
                  <li key={feature.title} className="space-y-2">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-semibold">{feature.title}</h3>
                    <p className="text-pretty text-muted-foreground">{feature.body}</p>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="themes-title" className="bg-card py-20">
          <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
            <div className="space-y-2 text-center">
              <h2
                id="themes-title"
                className="font-display text-[1.625rem] leading-[1.25] font-semibold tracking-tight sm:text-4xl"
              >
                Pilih tema undanganmu
              </h2>
              <p className="text-muted-foreground">
                Ganti tema kapan saja; isi undanganmu tetap utuh.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {themeRegistry.map((theme) => (
                // No mockups here: the hero already shows them, and each one is a whole page.
                <ThemeCard key={theme.id} theme={theme} mockup={false} className="bg-background" />
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="faq-title" className="py-20">
          <div className="mx-auto max-w-3xl space-y-8 px-4 sm:px-6">
            <h2
              id="faq-title"
              className="text-center font-display text-[1.625rem] leading-[1.25] font-semibold tracking-tight sm:text-4xl"
            >
              Pertanyaan umum
            </h2>
            <div className="divide-y rounded-2xl bg-card ring-1 ring-foreground/10">
              {FAQS.map((faq) => (
                <details key={faq.question} className="group px-5">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <span
                      aria-hidden="true"
                      className="text-xl text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pb-5 text-pretty text-muted-foreground">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="cta-title" className="px-4 pb-20 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-6 rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground">
            <h2
              id="cta-title"
              className="font-display text-[1.625rem] leading-[1.25] font-semibold tracking-tight sm:text-4xl"
            >
              Siap membuat undanganmu?
            </h2>
            <p className="mx-auto max-w-xl text-pretty opacity-90">
              Lihat tema yang tersedia dan bayangkan undanganmu di dalamnya.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link to="/themes">Jelajahi tema</Link>
              </Button>
              <PilotContactLink className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
