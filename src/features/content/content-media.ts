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
