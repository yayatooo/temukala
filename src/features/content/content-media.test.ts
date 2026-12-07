import { describe, expect, it } from 'vitest'
import { createEmptyContent } from './content.schema'
import { getReferencedMediaIds, withoutMediaReferences } from './content-media'

describe('getReferencedMediaIds', () => {
  it('collects cover, couple, gallery and music references once each, even in disabled sections', () => {
    const content = createEmptyContent()
    content.cover.photo = { mediaId: 'sampul' }
    content.couple.partners[1].photo = { mediaId: 'mempelai' }
    content.gallery = { enabled: false, photos: [{ mediaId: 'galeri' }, { mediaId: 'sampul' }] }
    content.music = { enabled: false, track: { mediaId: 'lagu' } }

    expect(getReferencedMediaIds(content).sort()).toEqual(['galeri', 'lagu', 'mempelai', 'sampul'])
    expect(getReferencedMediaIds(createEmptyContent())).toEqual([])
  })
})

describe('withoutMediaReferences', () => {
  it('removes every reference and switches off gallery and music', () => {
    const content = createEmptyContent()
    content.cover.photo = { mediaId: 'sampul' }
    content.gallery = { enabled: true, photos: [{ mediaId: 'galeri' }] }
    content.music = { enabled: true, track: { mediaId: 'lagu' } }

    const cleaned = withoutMediaReferences(content)
    expect(getReferencedMediaIds(cleaned)).toEqual([])
    expect(cleaned.gallery.enabled).toBe(false)
    expect(cleaned.music.enabled).toBe(false)
  })
})
