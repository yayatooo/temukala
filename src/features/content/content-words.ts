// Built-in wording for the opening and the closing signature (M11). The customer picks one and
// edits it freely; it is copied into the content, never referenced by id.
import type { InvitationWords } from './content.schema'

export type WordsTemplate = {
  id: string
  label: string
  words: Pick<InvitationWords, 'opening' | 'hostIntro'>
}

// Formal, Santai, Islami and Kristiani speak for the couple or anyone (the couple's names follow
// right after the opening); "Dari orang tua" speaks for the parents and goes with "Yang
// mengundang" filled in.
export const WORDS_TEMPLATES: readonly WordsTemplate[] = [
  {
    id: 'formal',
    label: 'Formal',
    words: {
      opening:
        'Dengan hormat, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan:',
      hostIntro: 'Kami yang berbahagia,',
    },
  },
  {
    id: 'santai',
    label: 'Santai',
    words: {
      opening:
        'Kami akan menikah! Kehadiran dan doa kamu akan membuat hari bahagia kami semakin lengkap.',
      hostIntro: 'Sampai jumpa,',
    },
  },
  {
    id: 'islami',
    label: 'Islami',
    words: {
      opening:
        'Assalamu’alaikum Warahmatullahi Wabarakatuh.\n\nDengan memohon rahmat dan rida Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan:',
      hostIntro: 'Wassalamu’alaikum Warahmatullahi Wabarakatuh.\n\nKami yang berbahagia,',
    },
  },
  {
    id: 'kristiani',
    label: 'Kristiani',
    words: {
      opening:
        'Salam sejahtera dalam kasih Tuhan kita Yesus Kristus.\n\nDengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan turut berbahagia dalam pemberkatan pernikahan:',
      hostIntro: 'Tuhan memberkati.\n\nKami yang berbahagia,',
    },
  },
  {
    id: 'orang-tua',
    label: 'Dari orang tua',
    words: {
      opening:
        'Dengan memohon rahmat Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami. Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
      hostIntro: 'Kami yang berbahagia,',
    },
  },
]

/**
 * The closing signature of an invitation: the intro line and who invites. Without a host name
 * the couple invites (their names are shown), so older content keeps its familiar ending.
 */
export function getSignature(words: InvitationWords | undefined, coupleNames: string) {
  return {
    intro: words?.hostIntro ?? '',
    hosts: words?.hosts || coupleNames,
  }
}
