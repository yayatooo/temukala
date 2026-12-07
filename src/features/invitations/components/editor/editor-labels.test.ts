import { describe, expect, it } from 'vitest'
import { describeIssuePath } from './editor-labels'

describe('describeIssuePath', () => {
  it.each([
    [['events', 1, 'venueName'], { section: 'events', label: 'Acara 2' }],
    [['couple', 'partners', 0, 'fullName'], { section: 'couple', label: 'Mempelai 1' }],
    [['gift', 'accounts', 2], { section: 'gift', label: 'Rekening 3' }],
    [['events'], { section: 'events', label: 'Acara' }],
    [['gallery', 'photos'], { section: 'gallery', label: 'Galeri' }],
  ])('%j → the item the customer must fix', (path, expected) => {
    expect(describeIssuePath(path)).toEqual(expected)
  })
})
