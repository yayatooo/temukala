// Indonesian names and messages for the customer editor (M7).

import { OPTIONAL_SECTIONS, type OptionalSection } from '@/features/content/content.schema'
import { SECTION_LABELS } from '@/features/content/content-display'
import type { getEditorStateFn } from '../../invitations.fn'

export type EditorState = Extract<Awaited<ReturnType<typeof getEditorStateFn>>, { ok: true }>
export type EditorErrorCode = Extract<
  Awaited<ReturnType<typeof getEditorStateFn>>,
  { ok: false }
>['code']

export const EDITOR_SECTIONS = ['cover', 'couple', 'words', 'events', ...OPTIONAL_SECTIONS] as const
export type EditorSection = (typeof EDITOR_SECTIONS)[number]

export const EDITOR_SECTION_LABELS: Record<EditorSection, string> = {
  cover: 'Sampul',
  couple: 'Mempelai',
  words: 'Kata pengantar & pengundang',
  events: 'Acara',
  ...SECTION_LABELS,
}

export const isOptionalSection = (section: EditorSection): section is OptionalSection =>
  (OPTIONAL_SECTIONS as readonly string[]).includes(section)

/** Anchor of a section in the editor, for "what is missing" links. */
export const sectionAnchor = (section: string) => `bagian-${section}`

const ITEM_LABELS: Record<string, string> = {
  partners: 'Mempelai',
  events: 'Acara',
  items: 'Cerita',
  accounts: 'Rekening',
}

/** e.g. ['events', 1, 'venueName'] → "Acara 2" (the item a publish issue is about). */
export function describeIssuePath(path: readonly PropertyKey[]) {
  const section = String(path[0] ?? '')
  const known = EDITOR_SECTIONS.find((candidate) => candidate === section)
  const label = known ? EDITOR_SECTION_LABELS[known] : section
  for (let index = 0; index < path.length - 1; index++) {
    const key = String(path[index])
    const position = path[index + 1]
    if (ITEM_LABELS[key] && typeof position === 'number') {
      return { section, label: `${ITEM_LABELS[key]} ${position + 1}` }
    }
  }
  return { section, label }
}

export const EDITOR_ERRORS: Record<EditorErrorCode, string> = {
  not_found: 'Undangan Anda belum tersedia. Hubungi admin Temukala.',
  slug_invalid: 'Alamat undangan tidak valid.',
  slug_taken: 'Alamat ini sudah dipakai undangan lain.',
  slug_locked: 'Alamat undangan tidak bisa diubah setelah pernah diterbitkan.',
  owner_has_invitation: 'Anda sudah memiliki undangan.',
  link_expiry_invalid: 'Pilih 2 sampai 7 hari.',
  link_ended: 'Masa berlaku tautan sudah berakhir dan tidak bisa diubah lagi.',
  theme_unavailable: 'Tema ini tidak tersedia.',
  suspended: 'Undangan sedang ditangguhkan. Hubungi admin Temukala.',
  access_ended: 'Masa akses undangan sudah berakhir. Hubungi admin Temukala.',
  not_publishable: 'Masih ada yang perlu dilengkapi sebelum terbit.',
  draft_conflict: 'Undangan sudah diubah dari perangkat lain.',
  media_invalid: 'Ada foto atau musik yang tidak bisa dipakai. Pilih ulang dari Media.',
  // Admin-only refusal; listed for completeness.
  confirmation_mismatch: 'Konfirmasi tidak sesuai.',
}

export const UNEXPECTED_ERROR = 'Terjadi kesalahan. Coba lagi beberapa saat lagi.'

/** Browser event a collapsed section listens to (links from the missing-items list). */
export const OPEN_SECTION_EVENT = 'temukala:buka-bagian'

export function openSection(section: string) {
  window.dispatchEvent(new CustomEvent<string>(OPEN_SECTION_EVENT, { detail: section }))
}
