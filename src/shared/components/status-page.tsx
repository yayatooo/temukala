import { type ErrorComponentProps, Link, useRouter } from '@tanstack/react-router'
import { cn } from 'cn'
import type { ReactNode } from 'react'
import { BrandLogo } from '@/shared/components/brand-logo'
import { Button } from '@/shared/ui/button'

const NOT_FOUND = {
  title: 'Halaman tidak ditemukan',
  body: 'Alamat ini mungkin salah ketik atau halamannya sudah tidak ada.',
}
const LOAD_ERROR = {
  title: 'Halaman gagal dimuat',
  body: 'Terjadi kendala saat memuat halaman. Coba lagi sebentar lagi.',
}

function StatusMessage({
  title,
  body,
  alert,
  children,
}: {
  title: string
  body: string
  alert?: boolean
  children: ReactNode
}) {
  return (
    <div role={alert ? 'alert' : undefined} className="max-w-sm space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl leading-[1.3] font-semibold tracking-tight text-balance">
          {title}
        </h1>
        <p className="leading-relaxed text-pretty text-muted-foreground">{body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  )
}

/**
 * Where the message sits. Inside a layout (dashboard, admin) the shell already has its <main>
 * and logo, so the message is a plain block; at the root it is the whole page.
 */
function StatusFrame({ fullPage, children }: { fullPage: boolean; children: ReactNode }) {
  const className = 'flex flex-col items-center justify-center-safe gap-8 px-6 py-10 text-center'
  if (!fullPage) return <div className={cn(className, 'min-h-[60svh]')}>{children}</div>
  return (
    <main className={cn(className, 'min-h-svh bg-background text-foreground')}>
      {children}
      <BrandLogo className="h-5" />
    </main>
  )
}

function HomeLink({ variant }: { variant?: 'outline' }) {
  return (
    <Button asChild variant={variant}>
      <Link to="/">Ke beranda</Link>
    </Button>
  )
}

function NotFound({ fullPage }: { fullPage: boolean }) {
  return (
    <StatusFrame fullPage={fullPage}>
      <StatusMessage {...NOT_FOUND}>
        <HomeLink />
      </StatusMessage>
    </StatusFrame>
  )
}

/** Never shows the error itself: it can hold internal details, and it is in English. */
function LoadError({ fullPage }: { fullPage: boolean }) {
  const router = useRouter()
  return (
    <StatusFrame fullPage={fullPage}>
      <StatusMessage {...LOAD_ERROR} alert>
        <Button onClick={() => void router.invalidate()}>Coba lagi</Button>
        <HomeLink variant="outline" />
      </StatusMessage>
    </StatusFrame>
  )
}

/** Router default for an unknown path below a layout (inside its shell). */
export function NotFoundPage() {
  return <NotFound fullPage={false} />
}

/** Router default for a page that failed to load below a layout (inside its shell). */
export function ErrorPage(_props: ErrorComponentProps) {
  return <LoadError fullPage={false} />
}

/** The root route's not-found: a whole, branded page. */
export function RootNotFoundPage() {
  return <NotFound fullPage />
}

/** The root route's error: a whole, branded page. */
export function RootErrorPage(_props: ErrorComponentProps) {
  return <LoadError fullPage />
}
