import { describe, expect, it } from 'vitest'
import { shareMessageSchema } from './guests.schema'
import {
  DEFAULT_SHARE_MESSAGE,
  renderShareMessage,
  SHARE_MESSAGE_MAX_LENGTH,
  SHARE_TEMPLATES,
} from './share-message'

const values = {
  guestName: 'Budi Santoso',
  link: 'https://temukala.test/anin-adit/budi-santoso-k7fq2xp9m3',
  coupleNames: 'Anin & Adit',
}

describe('share message', () => {
  it('fills every placeholder, also when one is used twice', () => {
    expect(
      renderShareMessage('Hai {nama_tamu}! {tautan}\nDari {mempelai} untuk {nama_tamu}', values),
    ).toBe(`Hai Budi Santoso! ${values.link}\nDari Anin & Adit untuk Budi Santoso`)
  })

  it('uses the default template when the customer saved none', () => {
    expect(renderShareMessage(null, values)).toBe(renderShareMessage(DEFAULT_SHARE_MESSAGE, values))
    expect(renderShareMessage(null, values)).toContain(values.link)
  })

  it('adds the link at the end when the message has no {tautan}', () => {
    expect(renderShareMessage('Datang ya, {nama_tamu}.\n\n', values)).toBe(
      `Datang ya, Budi Santoso.\n\n${values.link}`,
    )
  })

  it('treats placeholder text inside a guest name as text', () => {
    const tricky = { ...values, guestName: 'Budi {tautan}' }
    expect(renderShareMessage('Untuk {nama_tamu}: {tautan}', tricky)).toBe(
      `Untuk Budi {tautan}: ${values.link}`,
    )
  })

  it('leaves unknown braces alone', () => {
    expect(renderShareMessage('{nama} {tautan}', values)).toBe(`{nama} ${values.link}`)
  })

  it('every built-in template carries the guest name, link and couple', () => {
    for (const template of SHARE_TEMPLATES) {
      const message = renderShareMessage(template.text, values)
      expect(message).toContain(values.guestName)
      expect(message).toContain(values.link)
      expect(message).toContain(values.coupleNames)
      expect(shareMessageSchema.safeParse({ message: template.text }).success).toBe(true)
    }
  })

  it('accepts null (back to default), refuses empty or too long messages', () => {
    expect(shareMessageSchema.parse({ message: null })).toEqual({ message: null })
    expect(shareMessageSchema.parse({ message: '  Hai {nama_tamu}  ' })).toEqual({
      message: 'Hai {nama_tamu}',
    })
    expect(shareMessageSchema.safeParse({ message: '   ' }).success).toBe(false)
    expect(
      shareMessageSchema.safeParse({ message: 'x'.repeat(SHARE_MESSAGE_MAX_LENGTH + 1) }).success,
    ).toBe(false)
  })
})
