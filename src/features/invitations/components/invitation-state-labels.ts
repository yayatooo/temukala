// What the customer sees about their invitation's public state (from the eligibility function).
import type { EditorState } from './editor/editor-labels'

type Tone = 'default' | 'secondary' | 'muted' | 'destructive'

export const CUSTOMER_INVITATION_STATE: Record<
  EditorState['state'],
  { label: string; tone: Tone; hint: string }
> = {
  live: { label: 'Tayang', tone: 'default', hint: 'Tamu dapat membuka undangan Anda.' },
  draft: { label: 'Draf', tone: 'muted', hint: 'Belum diterbitkan. Tamu belum bisa membukanya.' },
  suspended: {
    label: 'Ditangguhkan',
    tone: 'destructive',
    hint: 'Undangan ditangguhkan oleh admin Temukala. Hubungi admin untuk informasi.',
  },
  owner_suspended: {
    label: 'Ditangguhkan',
    tone: 'destructive',
    hint: 'Akun Anda ditangguhkan. Hubungi admin Temukala.',
  },
  access_ended: {
    label: 'Akses berakhir',
    tone: 'muted',
    hint: 'Masa akses undangan sudah berakhir. Hubungi admin Temukala untuk memperpanjang.',
  },
  link_ended: {
    label: 'Berakhir',
    tone: 'muted',
    hint: 'Masa berlaku tautan sudah lewat. Tamu melihat ucapan terima kasih.',
  },
}
