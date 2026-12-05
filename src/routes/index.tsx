import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: LandingPage })

// Placeholder until M12 (landing + theme catalog). Copy from docs/brand/BRAND_GUIDELINES.md §07.
function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6">
      <img
        src="/brand/temukala-horizontal-brand.svg"
        alt="Temukala"
        width={240}
        height={32}
        className="h-auto w-60"
      />
      <h1 className="font-display text-4xl leading-[1.15] font-semibold tracking-tight text-primary text-balance sm:text-5xl">
        Setiap temu, punya cerita.
      </h1>
      <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
        Buat undangan pernikahan yang personal, bagikan kepada orang terkasih, dan kelola konfirmasi
        kehadiran dalam satu tempat.
      </p>
    </main>
  )
}
