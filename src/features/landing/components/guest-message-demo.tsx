import { DEFAULT_SHARE_MESSAGE } from '@/features/guests/share-message'
import { toDemoGuestName } from '../demo-guest'

// The greeting, the first sentence and the link are enough to show who the message is for.
const [GREETING, FIRST_SENTENCE] = DEFAULT_SHARE_MESSAGE.split('\n\n')
const EXCERPT = [GREETING, FIRST_SENTENCE, '{tautan}'].join('\n\n')

/**
 * An excerpt of the product's own default message, addressed to the guest name typed in the
 * hero. It shows what "a personal link for every guest" means. Nothing is stored or sent.
 */
export function GuestMessageDemo({ typedName }: { typedName: string }) {
  const guestName = toDemoGuestName(typedName)

  return (
    // Opposing round corners: the brand's Signature Frame (brand §05).
    <figure className="rounded-lg rounded-tl-[2rem] rounded-br-[2rem] bg-background p-5 sm:rounded-tl-[3rem] sm:rounded-br-[3rem] sm:p-8">
      <figcaption className="mb-3 text-[0.9375rem] text-muted-foreground sm:mb-4 sm:text-sm">
        Cuplikan pesan undangan
      </figcaption>
      <p className="leading-6 wrap-anywhere sm:leading-7 whitespace-pre-line">
        {EXCERPT.split(/(\{\w+\})/).map((part) => {
          if (part === '{nama_tamu}') {
            return (
              <strong
                key={part}
                className="font-display text-lg leading-tight sm:text-2xl font-semibold text-primary"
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
          return part
        })}
      </p>
    </figure>
  )
}
