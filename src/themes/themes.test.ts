import { describe, expect, it } from 'vitest'
import { invitationContentSchema } from '@/features/content/content.schema'
import sample from './fixtures/sample-invitation.json'
import { themeRegistry } from './registry'
import { getHiddenSections } from './types'

describe('themes', () => {
  it('have unique ids (ids are stored on invitations)', () => {
    const ids = themeRegistry.map((theme) => theme.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('report enabled sections a theme cannot show, and only those', () => {
    const content = invitationContentSchema.parse(structuredClone(sample))
    content.loveStory.enabled = false

    const hidden = getHiddenSections(content, {
      supportedSections: ['countdown', 'loveStory', 'rsvp'],
    })
    expect(hidden).toEqual(['gallery', 'gift', 'music', 'closing'])
  })
})
