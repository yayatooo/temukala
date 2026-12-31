import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { invitationContentSchema } from '@/features/content/content.schema'
import sample from '@/themes/fixtures/sample-invitation.json'
import { themeRegistry } from '@/themes/registry'
import {
  DEMO_GUEST_NAME_MAX,
  DEMO_READY_MESSAGE,
  demoGuestMessage,
  GENERAL_GUEST,
  readDemoGuestName,
} from './demo-guest'

const landingPage = { page: 'landing' }
const demo = { origin: 'https://temukala.test', parent: landingPage }

/** What the demo page makes of a message; by default one sent by the landing page around it. */
function receive(data: unknown, from: { origin?: string; source?: unknown } = {}) {
  return readDemoGuestName({ origin: demo.origin, source: landingPage, data, ...from }, demo)
}

describe('guest name received by a theme demo', () => {
  it('takes the name typed on the landing page', () => {
    expect(receive(demoGuestMessage('Bude Ratna'))).toBe('Bude Ratna')
  })

  it.each([
    ['nothing', ''],
    ['only spaces', '  \n\t '],
    ['only invisible characters', '\u200b\u202e'],
  ])('goes back to the general greeting for %s', (_case, typed) => {
    expect(receive(demoGuestMessage(typed))).toBe(GENERAL_GUEST)
  })

  it('keeps the name on one line without invisible characters', () => {
    expect(receive(demoGuestMessage('  Bude\n\n Ratna\u202e '))).toBe('Bude Ratna')
  })

  it('cuts a long name, without splitting an emoji', () => {
    expect(receive(demoGuestMessage('a'.repeat(500)))).toBe('a'.repeat(DEMO_GUEST_NAME_MAX))
    const upToTheLimit = `${'a'.repeat(DEMO_GUEST_NAME_MAX - 1)}🌸`
    expect(receive(demoGuestMessage(`${upToTheLimit}bbb`))).toBe(upToTheLimit)
  })

  it('ignores a name from another site or another window', () => {
    const message = demoGuestMessage('Bude Ratna')
    expect(receive(message, { origin: 'https://other.test' })).toBeNull()
    expect(receive(message, { source: { page: 'other' } })).toBeNull()
  })

  it.each([
    ['text', 'Bude Ratna'],
    ['nothing', null],
    ['another message', DEMO_READY_MESSAGE],
    ['a name that is not text', { ...demoGuestMessage(''), name: { html: '<b>Ratna</b>' } }],
  ])('ignores %s', (_case, data) => {
    expect(receive(data)).toBeNull()
  })

  it.each(themeRegistry.map((theme) => [theme.name, theme] as const))(
    'shows markup in a name as plain text on %s',
    (_name, theme) => {
      const displayName = receive(demoGuestMessage('<img src=x onerror=alert(1)>'))
      if (displayName === null) throw new Error('The name was not received.')
      const content = invitationContentSchema.parse(structuredClone(sample))
      const html = renderToString(
        createElement(theme.Component, { content, media: {}, guest: { displayName } }),
      )
      expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
      expect(html).not.toContain('<img src=x')
    },
  )
})
