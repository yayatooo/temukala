import { Copy } from 'lucide-react'
import { toast } from 'sonner'

type GiftCardProps = {
  bankName: string
  accountNumber: string
  accountHolder: string
}

/** One bank account with a copy button. Shown only when the couple enabled gifts. */
export function GiftCard({ bankName, accountNumber, accountHolder }: GiftCardProps) {
  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(accountNumber.replace(/\D/g, ''))
      toast.success('Nomor rekening berhasil disalin.')
    } catch {
      toast.error('Gagal menyalin. Salin nomor rekening secara manual.')
    }
  }

  return (
    <div className="space-y-3 rounded-2xl bg-(--theme-surface) p-5 text-left ring-1 ring-(--theme-line)">
      <p className="text-sm font-medium text-(--theme-muted)">{bankName}</p>
      <p className="font-display text-xl font-semibold tracking-wide tabular-nums break-all select-all">
        {accountNumber}
      </p>
      <p className="text-sm break-words">a.n. {accountHolder}</p>
      <button
        type="button"
        onClick={copyNumber}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-(--theme-muted) px-4 text-sm font-medium outline-none hover:bg-(--theme-bg) focus-visible:ring-2 focus-visible:ring-(--theme-fg)"
      >
        <Copy className="size-4" aria-hidden="true" />
        Salin nomor
      </button>
    </div>
  )
}
