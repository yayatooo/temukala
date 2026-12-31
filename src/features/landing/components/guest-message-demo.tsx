import { useId, useState } from 'react'
import { DEFAULT_SHARE_MESSAGE } from '@/features/guests/share-message'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

// Sample values, the same as in the theme demos.
const SAMPLE_COUPLE = 'Anin & Adit'
const GENERAL_GUEST = 'Bapak/Ibu/Saudara/i'

/**
 * The product's own default message, addressed to the guest name the visitor types. It shows
 * what "a personal link for every guest" means. Nothing is stored or sent.
 */
export function GuestMessageDemo() {
  const [typedName, setTypedName] = useState('')
  const inputId = useId()
  const guestName = typedName.trim() || GENERAL_GUEST

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor={inputId}>Coba tulis nama tamu</Label>
        <Input
          id={inputId}
          value={typedName}
          onChange={(event) => setTypedName(event.target.value)}
          placeholder="Contoh: Bude Ratna"
          maxLength={60}
          autoComplete="off"
        />
      </div>
      {/* Opposing round corners: the brand's Signature Frame (brand §05). */}
      <figure className="rounded-lg rounded-tl-[3rem] rounded-br-[3rem] bg-background px-6 py-8 sm:px-10 sm:py-10">
        <figcaption className="mb-6 text-sm text-muted-foreground">
          Contoh pesan undangan
        </figcaption>
        <p className="leading-7 wrap-anywhere whitespace-pre-line">
          {DEFAULT_SHARE_MESSAGE.split(/(\{\w+\})/).map((part) => {
            if (part === '{nama_tamu}') {
              return (
                <strong
                  key={part}
                  className="font-display text-2xl leading-tight font-semibold text-primary"
                >
                  {guestName}
                </strong>
              )
            }
            if (part === '{tautan}') {
              return (
                <span key={part} className="font-medium text-primary">
                  [tautan personal untuk {guestName}]
                </span>
              )
            }
            if (part === '{mempelai}') return SAMPLE_COUPLE
            return part
          })}
        </p>
      </figure>
    </div>
  )
}
