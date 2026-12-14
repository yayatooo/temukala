import { BrandLogo } from '@/shared/components/brand-logo'

const MESSAGES = {
  unavailable: {
    title: 'Undangan belum tersedia',
    body: 'Silakan hubungi pengirim undangan.',
  },
  ended: {
    title: 'Undangan ini sudah berakhir',
    body: 'Terima kasih atas doa dan kehadiran Anda.',
  },
  // Too many requests from this connection (public read rate limit, D12).
  busy: {
    title: 'Sedang ramai',
    body: 'Terlalu banyak yang membuka dari jaringan ini. Coba buka lagi sebentar lagi.',
  },
} as const

/** Shown instead of an invitation that guests may not see. Never shows any content. */
export function InvitationStatus({ state }: { state: keyof typeof MESSAGES }) {
  const message = MESSAGES[state]
  return (
    <main className="flex min-h-svh flex-col items-center justify-center-safe gap-8 px-6 py-10 text-center">
      <div className="max-w-sm space-y-2">
        <h1 className="text-2xl leading-[1.3] font-semibold tracking-tight text-balance text-foreground">
          {message.title}
        </h1>
        <p className="leading-relaxed text-pretty text-muted-foreground">{message.body}</p>
      </div>
      <BrandLogo className="h-5" />
    </main>
  )
}
