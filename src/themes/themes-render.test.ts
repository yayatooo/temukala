import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { invitationContentSchema } from '@/features/content/content.schema'
import sample from './fixtures/sample-invitation.json'
import { themeRegistry } from './registry'

// Server render of every theme with the sample invitation: what guests get before JavaScript.
const content = () => invitationContentSchema.parse(structuredClone(sample))
type Theme = (typeof themeRegistry)[number]
const render = (
  theme: Theme,
  props: { content?: ReturnType<typeof content>; guest?: { displayName: string } } = {},
) => renderToString(createElement(theme.Component, { content: content(), media: {}, ...props }))

describe.each(themeRegistry.map((theme) => [theme.name, theme] as const))(
  'theme %s',
  (_name, theme) => {
    it('shows the guest, the opening and who invites', () => {
      const html = render(theme, { guest: { displayName: 'Budi Santoso' } })
      expect(html).toContain('Budi Santoso')
      expect(html).toContain('Dengan memohon rahmat Tuhan Yang Maha Esa')
      expect(html).toContain('Kami yang berbahagia,')
      expect(html).toContain('Keluarga Bapak Hendra Wijaya &amp; Keluarga Bapak Bambang Suryadi')
    })

    it('leaves out an empty opening and signature intro, and names no hosts', () => {
      const plain = content()
      plain.words = { opening: '', hostIntro: '', hosts: '' }
      const html = render(theme, { content: plain })
      expect(html).not.toContain('Dengan memohon rahmat')
      expect(html).not.toContain('Kami yang berbahagia,')
      expect(html).not.toContain('Keluarga Bapak Hendra Wijaya')
    })

    it('without hosts, the intro still leads to the couple when the closing message is off', () => {
      const introOnly = content()
      introOnly.closing.enabled = false
      introOnly.words = { opening: '', hostIntro: 'Kami yang berbahagia,', hosts: '' }
      const html = render(theme, { content: introOnly })
      // The couple's names already appear on the cover, so check the signature line itself.
      expect(html).toContain('Kami yang berbahagia,')
      expect(html).not.toContain('Keluarga Bapak Hendra Wijaya')
    })

    it('shows who invites even when the closing message is off', () => {
      const noClosing = content()
      noClosing.closing.enabled = false
      const html = render(theme, { content: noClosing })
      expect(html).toContain('Keluarga Bapak Hendra Wijaya')
      expect(html).toContain('Kami yang berbahagia,')
    })
  },
)
