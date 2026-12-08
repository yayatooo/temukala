import { describe, expect, it } from 'vitest'
import sample from '@/themes/fixtures/sample-invitation.json'
import {
  createEmptyContent,
  invitationContentSchema,
  publishableContentSchema,
  wordsSchema,
} from './content.schema'
import { getSignature, WORDS_TEMPLATES } from './content-words'

describe('invitation wording (M11)', () => {
  it('content saved before M11 (no words) is still valid and publishable', () => {
    const { words: _ignored, ...older } = structuredClone(sample)
    const parsed = invitationContentSchema.parse(older)
    expect(parsed.words).toBeUndefined()
    expect(publishableContentSchema.safeParse(parsed).success).toBe(true)
  })

  it('new invitations start with empty wording', () => {
    expect(createEmptyContent().words).toEqual({ opening: '', hostIntro: '', hosts: '' })
  })

  it('every built-in template fits the limits', () => {
    for (const template of WORDS_TEMPLATES) {
      expect(wordsSchema.safeParse({ ...template.words, hosts: '' }).success).toBe(true)
    }
    expect(new Set(WORDS_TEMPLATES.map((template) => template.id)).size).toBe(
      WORDS_TEMPLATES.length,
    )
  })

  it('the signature names the hosts, or the couple when no host is set', () => {
    const couple = 'Anin & Adit'
    expect(getSignature(undefined, couple)).toEqual({ intro: '', hosts: couple })
    expect(
      getSignature({ opening: '', hostIntro: 'Kami yang berbahagia,', hosts: '' }, couple),
    ).toEqual({ intro: 'Kami yang berbahagia,', hosts: couple })
    expect(
      getSignature(
        { opening: '', hostIntro: 'Kami yang berbahagia,', hosts: 'Keluarga Bapak Ahmad' },
        couple,
      ),
    ).toEqual({ intro: 'Kami yang berbahagia,', hosts: 'Keluarga Bapak Ahmad' })
  })

  it('refuses wording over the limits', () => {
    expect(
      wordsSchema.safeParse({ opening: 'x'.repeat(1001), hostIntro: '', hosts: '' }).success,
    ).toBe(false)
    expect(
      wordsSchema.safeParse({ opening: '', hostIntro: '', hosts: 'x'.repeat(301) }).success,
    ).toBe(false)
    expect(
      wordsSchema.safeParse({ opening: '', hostIntro: 'x'.repeat(201), hosts: '' }).success,
    ).toBe(false)
  })

  it('only the parents template speaks of "putra-putri kami"', () => {
    const parentsOnly = WORDS_TEMPLATES.filter((template) =>
      template.words.opening.includes('putra-putri kami'),
    ).map((template) => template.id)
    expect(parentsOnly).toEqual(['orang-tua'])
  })
})
