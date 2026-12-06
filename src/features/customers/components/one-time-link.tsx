import { Check, Copy } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { formatDateTime } from './customer-labels'

type OneTimeLinkProps = {
  label: string
  url: string
  expiresAt: Date
}

/**
 * Shows an account link once so the admin can send it (no email in the pilot). It is not
 * stored in readable form, so leaving the page means creating a new one.
 */
export function OneTimeLink({ label, url, expiresAt }: OneTimeLinkProps) {
  const inputId = useId()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('Link berhasil disalin.')
    } catch {
      toast.error('Gagal menyalin. Salin link secara manual.')
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          readOnly
          value={url}
          className="font-mono"
          onFocus={(event) => event.currentTarget.select()}
        />
        <Button type="button" className="shrink-0" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? 'Tersalin' : 'Salin'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Berlaku sampai {formatDateTime(expiresAt)} WIB dan hanya bisa dipakai sekali. Link ini tidak
        ditampilkan lagi setelah halaman ditutup.
      </p>
    </div>
  )
}
