import { type ErrorComponentProps, Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { BrandLogo } from '@/shared/components/brand-logo'
import { Button } from '@/shared/ui/button'

function StatusPage({
  title,
  body,
  children,
}: {
  title: string
  body: string
  children: ReactNode
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center-safe gap-8 bg-background px-6 py-10 text-center text-foreground">
      <div className="max-w-sm space-y-2">
        <h1 className="text-2xl leading-[1.3] font-semibold tracking-tight text-balance">
          {title}
        </h1>
        <p className="leading-relaxed text-pretty text-muted-foreground">{body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
      <BrandLogo className="h-5" />
    </main>
  )
}

/** Any path no route matches (router default). */
export function NotFoundPage() {
  return (
    <StatusPage
      title="Halaman tidak ditemukan"
      body="Alamat ini mungkin salah ketik atau halamannya sudah tidak ada."
    >
      <Button asChild>
        <Link to="/">Ke beranda</Link>
      </Button>
    </StatusPage>
  )
}

/**
 * A page that failed to load (router default). Never shows the error itself: it can hold
 * internal details, and it is in English.
 */
export function ErrorPage(_props: ErrorComponentProps) {
  const router = useRouter()
  return (
    <StatusPage title="Halaman gagal dimuat" body="Periksa koneksi internet Anda, lalu coba lagi.">
      <Button onClick={() => void router.invalidate()}>Coba lagi</Button>
      <Button asChild variant="outline">
        <Link to="/">Ke beranda</Link>
      </Button>
    </StatusPage>
  )
}
