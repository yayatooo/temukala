import { BrandLogo } from '@/shared/components/brand-logo'
import { Button } from '@/shared/ui/button'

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
    title: 'Undangan sedang ramai dibuka',
    body: 'Silakan coba buka kembali dalam beberapa saat.',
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
      {/*
        In-app browsers (WhatsApp) often hide their reload button. A GET form without an action
        reloads this same address, and works before the page has hydrated (slow phones).
      */}
      {state === 'busy' ? (
        <form method="get">
          <Button type="submit" variant="outline">
            Muat ulang
          </Button>
        </form>
      ) : null}
      <BrandLogo className="h-5" />
    </main>
  )
}
