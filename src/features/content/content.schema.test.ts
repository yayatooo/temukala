import { describe, expect, it } from 'vitest'
import sample from '@/themes/fixtures/sample-invitation.json'
import {
  createEmptyContent,
  type InvitationContent,
  invitationContentSchema,
  parseStoredContent,
  publishableContentSchema,
} from './content.schema'

const valid = (): InvitationContent => invitationContentSchema.parse(structuredClone(sample))

function firstEvent(content: InvitationContent) {
  const event = content.events[0]
  if (!event) throw new Error('The sample invitation must have an event')
  return event
}

function publishIssues(content: InvitationContent) {
  const result = publishableContentSchema.safeParse(content)
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))
}

describe('invitation content contract v1', () => {
  it('accepts the sample invitation and is ready to publish', () => {
    expect(publishIssues(valid())).toEqual([])
  })

  it('lets an unfinished draft be stored but not published', () => {
    const draft = createEmptyContent()
    expect(invitationContentSchema.safeParse(draft).success).toBe(true)
    expect(publishIssues(draft)).toEqual(
      expect.arrayContaining([
        'couple.partners.0.fullName',
        'couple.partners.1.fullName',
        'events',
      ]),
    )
  })

  it('requires the details of every event', () => {
    const content = valid()
    content.events.push({ ...firstEvent(content), name: '', venueName: '', address: '' })
    expect(publishIssues(content)).toEqual([
      'events.2.name',
      'events.2.venueName',
      'events.2.address',
    ])
  })

  it('keeps the content of a disabled section and does not require it', () => {
    const content = valid()
    content.gallery = { enabled: false, photos: [] }
    content.gift = {
      enabled: false,
      accounts: [{ bankName: '', accountNumber: '', accountHolder: '' }],
    }
    content.loveStory.enabled = false

    const parsed = invitationContentSchema.parse(content)
    expect(parsed.loveStory.items).toHaveLength(2)
    expect(publishIssues(parsed)).toEqual([])
  })

  it('requires what an enabled section needs', () => {
    const content = valid()
    content.gallery.photos = []
    content.music.track = undefined
    content.closing.message = ''
    content.gift.accounts = [{ bankName: 'Bank Contoh', accountNumber: '', accountHolder: 'Anin' }]
    expect(publishIssues(content)).toEqual([
      'gallery.photos',
      'gift.accounts.0',
      'music.track',
      'closing.message',
    ])
  })

  it('allows at most 3 gift accounts', () => {
    const account = { bankName: 'Bank Contoh', accountNumber: '123', accountHolder: 'Anin' }
    const content = {
      ...valid(),
      gift: { enabled: true, accounts: [account, account, account, account] },
    }
    expect(invitationContentSchema.safeParse(content).success).toBe(false)
  })

  it('rejects dates that do not exist (they would break rendering)', () => {
    for (const date of ['2027-02-30', '2027-13-01', '2027-2-14']) {
      const content = valid()
      firstEvent(content).date = date
      expect(invitationContentSchema.safeParse(content).success).toBe(false)
    }
    const leapDay = valid()
    firstEvent(leapDay).date = '2028-02-29'
    expect(invitationContentSchema.safeParse(leapDay).success).toBe(true)
  })

  it('requires every love story entry and a gift account number with digits', () => {
    const content = valid()
    content.loveStory.items.push({ title: '', story: '' })
    content.gift.accounts = [
      { bankName: 'Bank Contoh', accountNumber: '- -', accountHolder: 'Anin' },
    ]
    expect(publishIssues(content)).toEqual([
      'loveStory.items.2.title',
      'loveStory.items.2.story',
      'gift.accounts.0',
    ])
  })

  it('accepts an empty map link while the couple has not added one', () => {
    const content = valid()
    firstEvent(content).mapUrl = ''
    expect(publishIssues(content)).toEqual([])
  })

  it('rejects map links that are not https and unknown schema versions', () => {
    const insecure = valid()
    firstEvent(insecure).mapUrl = 'http://maps.example.com'
    expect(invitationContentSchema.safeParse(insecure).success).toBe(false)
    expect(() => parseStoredContent({ ...valid(), schemaVersion: 2 })).toThrow()
  })
})
