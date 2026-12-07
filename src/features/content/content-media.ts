import type { InvitationContent } from './content.schema'

/**
 * Every media id the content points at (cover, couple photos, gallery, music), whether the
 * section is enabled or not: a disabled section can be enabled again with the same files.
 */
export function getReferencedMediaIds(content: InvitationContent): string[] {
  const ids = [
    content.cover.photo?.mediaId,
    ...content.couple.partners.map((partner) => partner.photo?.mediaId),
    ...content.gallery.photos.map((photo) => photo.mediaId),
    content.music.track?.mediaId,
  ]
  return [...new Set(ids.filter((id): id is string => Boolean(id)))]
}

/**
 * The same content without any media reference; gallery and music are switched off because
 * they need media to publish. For content whose media does not exist in this database (the
 * theme fixtures used by the dev seed and tests).
 */
export function withoutMediaReferences(content: InvitationContent): InvitationContent {
  return {
    ...content,
    cover: { ...content.cover, photo: undefined },
    couple: {
      partners: [
        { ...content.couple.partners[0], photo: undefined },
        { ...content.couple.partners[1], photo: undefined },
      ],
    },
    gallery: { enabled: false, photos: [] },
    music: { enabled: false },
  }
}
