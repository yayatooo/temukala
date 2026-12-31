// The guest name a visitor types on the landing page, shown on the cover of a framed theme demo.
// It travels as a browser message between two of our own pages: no URL, request or storage.
import { z } from 'zod'

/** Shown on a demo cover while no name is given. */
export const GENERAL_GUEST = 'Bapak/Ibu/Saudara/i'

/** Shorter than a real guest name may be: enough for a try-out, and it fits every hero cover. */
export const DEMO_GUEST_NAME_MAX = 40

const demoReadySchema = z.object({ type: z.literal('temukala:demo-ready') })
const demoGuestSchema = z.object({ type: z.literal('temukala:demo-guest'), name: z.string() })

/** Sent by a framed demo once it can receive a name. */
export const DEMO_READY_MESSAGE: z.infer<typeof demoReadySchema> = { type: 'temukala:demo-ready' }

export function isDemoReadyMessage(data: unknown) {
  return demoReadySchema.safeParse(data).success
}

/** Sent by the landing page to a framed demo. */
export function demoGuestMessage(name: string): z.infer<typeof demoGuestSchema> {
  return { type: 'temukala:demo-guest', name }
}

/** The typed text as one short line, or the general greeting when nothing readable is left. */
export function toDemoGuestName(typed: string) {
  const oneLine = typed
    .replace(/\s+/g, ' ')
    // Invisible characters would leave an empty-looking name or reverse the text around it.
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
  return Array.from(oneLine).slice(0, DEMO_GUEST_NAME_MAX).join('').trim() || GENERAL_GUEST
}

/**
 * The cover name in a message to a demo page, or null when the message is not a guest name from
 * the page that frames it: any other window can post messages here too.
 */
export function readDemoGuestName(
  message: { origin: string; source: unknown; data: unknown },
  demo: { origin: string; parent: unknown },
): string | null {
  if (message.origin !== demo.origin || message.source !== demo.parent) return null
  const parsed = demoGuestSchema.safeParse(message.data)
  return parsed.success ? toDemoGuestName(parsed.data.name) : null
}
