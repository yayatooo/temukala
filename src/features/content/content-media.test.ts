import { describe, expect, it } from 'vitest'
import { createEmptyContent } from './content.schema'
import { getReferencedMediaIds } from './content-media'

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
