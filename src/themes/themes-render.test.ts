import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { invitationContentSchema } from '@/features/content/content.schema'
import sample from './fixtures/sample-invitation.json'
import { themeRegistry } from './registry'

// Server render of every theme with the sample invitation: what guests get before JavaScript.
const content = () => invitationContentSchema.parse(structuredClone(sample))
const render = (Component: (typeof themeRegistry)[number]['Component'], props = {}) =>
  renderToString(createElement(Component, { content: content(), media: {}, ...props }))

describe.each(themeRegistry.map((theme) => [theme.name, theme] as const))(
  'theme %s',
  (_name, theme) => {
    it('shows the guest, the opening and who invites', () => {
      const html = render(theme.Component, { guest: { displayName: 'Budi Santoso' } })
      expect(html).toContain('Budi Santoso')
      expect(html).toContain('Dengan memohon rahmat Tuhan Yang Maha Esa')
      expect(html).toContain('Kami yang berbahagia,')
      expect(html).toContain('Keluarga Bapak Hendra Wijaya &amp; Keluarga Bapak Bambang Suryadi')
    })

    it('falls back to the couple when no host is set, and leaves out an empty opening', () => {
      const withoutHosts = content()
      withoutHosts.words = { opening: '', hostIntro: '', hosts: '' }
      const html = renderToString(
        createElement(theme.Component, { content: withoutHosts, media: {} }),
      )
      expect(html).not.toContain('Dengan memohon rahmat')
      expect(html).toContain('Anin &amp; Adit')
    })
  },
)
