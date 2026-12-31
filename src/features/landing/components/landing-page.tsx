import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { type ReactNode, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { FAQS, FEATURES, HOW_IT_WORKS } from '../landing-content'
import { GuestMessageDemo } from './guest-message-demo'
import { LandingHero } from './landing-hero'
import { PilotContactLink, SiteFooter, SiteHeader, type Visitor } from './site-chrome'
import { ThemeGallery } from './theme-gallery'

const SECTION_TITLE =
  'font-display text-2xl leading-[1.25] font-semibold tracking-tight text-balance sm:text-4xl'

const ITEM_TITLE = 'font-display text-lg leading-[1.35] font-semibold sm:text-[1.375rem]'

/** A section with its title on the left and its content, as open rows, on the right. */
function SplitSection({
  id,
  title,
  className,
  children,
}: {
  id: string
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-12 sm:gap-8 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-20">
        <h2 id={id} className={cn(SECTION_TITLE, 'lg:sticky lg:top-28 lg:self-start')}>
          {title}
        </h2>
        {children}
      </div>
    </section>
  )
}

/** The public landing page (M12): what Temukala is, how the pilot works, and the themes. */
export function LandingPage({ visitor }: { visitor: Visitor }) {
  // The guest name typed in the hero, also greeted by the sample message. Never stored or sent.
  const [typedName, setTypedName] = useState('')

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader visitor={visitor} />
      <main>
        <LandingHero typedName={typedName} onTypedNameChange={setTypedName} />

        <section aria-labelledby="sharing-title" className="bg-card">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:gap-8 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-20 lg:py-20">
            <div className="space-y-2 sm:space-y-4 lg:order-last">
              <h2 id="sharing-title" className={SECTION_TITLE}>
                Setiap tamu disapa dengan namanya
              </h2>
              <p className="max-w-[34rem] leading-relaxed text-pretty text-muted-foreground sm:text-lg">
                Kirim lewat WhatsApp, Instagram, atau aplikasi lain.
              </p>
            </div>
            <GuestMessageDemo typedName={typedName} />
          </div>
        </section>

        <section aria-labelledby="themes-title" className="bg-secondary">
          <ThemeGallery
            title={
              <h2 id="themes-title" className={SECTION_TITLE}>
                Pilih tema undanganmu
              </h2>
            }
          />
        </section>

        <section aria-labelledby="how-title">
          <div className="mx-auto max-w-6xl space-y-5 px-4 py-12 sm:space-y-8 sm:px-6 sm:py-16 lg:space-y-10 lg:py-20">
            <h2 id="how-title" className={SECTION_TITLE}>
              Cara kerjanya
            </h2>
            <ol className="grid gap-4 sm:gap-6 md:grid-cols-3 md:gap-8 lg:gap-12">
              {HOW_IT_WORKS.map((step, index) => (
                <li
                  key={step.title}
                  className="grid grid-cols-[1.25rem_1fr] content-start gap-x-3 gap-y-2 sm:grid-cols-[2rem_1fr] sm:gap-x-4 md:grid-cols-1 md:border-t md:border-primary/25 md:pt-5"
                >
                  <span
                    aria-hidden="true"
                    className={cn(ITEM_TITLE, 'text-muted-foreground tabular-nums')}
                  >
                    {index + 1}
                  </span>
                  <div className="space-y-0.5 sm:space-y-1">
                    <h3 className={ITEM_TITLE}>{step.title}</h3>
                    <p className="leading-relaxed text-pretty text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <SplitSection
          id="features-title"
          title="Semua yang kamu dan tamu butuhkan"
          className="bg-card"
        >
          {/* From 640px name and explanation read as one line; only the colour separates them. */}
          <ul className="space-y-3 leading-normal text-pretty sm:space-y-5 sm:font-display sm:text-[1.375rem] sm:leading-[1.4] lg:text-2xl lg:leading-[1.4]">
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <h3 className="font-semibold sm:inline">{feature.title}</h3>{' '}
                <p className="text-muted-foreground sm:inline">{feature.body}</p>
              </li>
            ))}
          </ul>
        </SplitSection>

        <SplitSection id="faq-title" title="Pertanyaan umum">
          <div className="divide-y border-y">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 font-medium sm:min-h-16 sm:py-4 sm:text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="text-xl text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[38rem] pb-4 leading-relaxed sm:pb-6 text-pretty text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </SplitSection>

        <section aria-labelledby="cta-title" className="px-4 pb-12 sm:px-6 sm:pb-16 lg:pb-20">
          <div className="mx-auto flex max-w-[69rem] flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-2xl bg-primary px-6 py-8 text-primary-foreground sm:gap-y-6 sm:rounded-3xl sm:px-10 sm:py-12 lg:px-12 lg:py-16">
            <h2 id="cta-title" className={cn(SECTION_TITLE, 'lg:text-5xl')}>
              Siap membuat undanganmu?
            </h2>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link to="/themes">Jelajahi tema</Link>
              </Button>
              <PilotContactLink className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter className="max-sm:gap-2 max-sm:py-8 max-sm:text-[0.9375rem]" />
    </div>
  )
}
