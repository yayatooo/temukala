import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { MessageCircle } from 'lucide-react'
import { BrandLogo } from '@/shared/components/brand-logo'
import { Button } from '@/shared/ui/button'
import { pilotWhatsAppUrl } from '../landing-content'

export type Visitor = { home: '/admin' | '/dashboard' } | null

/** Marketing header: logo, catalog, and "Masuk" (or the visitor's dashboard when signed in). */
export function SiteHeader({ visitor }: { visitor: Visitor }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="min-w-0 shrink rounded-md outline-none max-sm:flex max-sm:min-h-11 max-sm:items-center focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandLogo className="h-5 sm:h-6" />
        </Link>
        <nav aria-label="Utama" className="ml-auto flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/themes">Tema</Link>
          </Button>
          {/* Outline: the page's own primary CTA stays the only filled button in view. */}
          {visitor ? (
            <Button asChild size="sm" variant="outline">
              <Link to={visitor.home}>Dasbor</Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link to="/login">Masuk</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  )
}

/** "Tanya via WhatsApp" for pilot interest; nothing while no pilot number is configured. */
export function PilotContactLink({ className }: { className?: string }) {
  const url = pilotWhatsAppUrl()
  if (!url) return null
  return (
    <Button asChild variant="ghost" className={className}>
      <a href={url} target="_blank" rel="noreferrer">
        <MessageCircle aria-hidden="true" />
        Tanya via WhatsApp
        <span className="sr-only"> (buka di tab baru)</span>
      </a>
    </Button>
  )
}

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className="border-t border-border/60">
      <div
        className={cn(
          'mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6',
          className,
        )}
      >
        <BrandLogo className="h-5 self-start sm:self-auto" />
        <p className="sm:ml-4">Setiap temu, punya cerita.</p>
        <nav aria-label="Tautan bawah" className="flex gap-4 sm:ml-auto">
          <Link
            to="/themes"
            className="inline-flex min-h-11 items-center underline-offset-4 max-sm:min-w-11 hover:underline"
          >
            Tema
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center underline-offset-4 max-sm:min-w-11 hover:underline"
          >
            Masuk
          </Link>
        </nav>
      </div>
    </footer>
  )
}
