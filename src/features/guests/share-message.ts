// The message a customer sends with a guest's personal link (M8a). Shared by the message editor
// (preview), the share buttons, and the server (validation). Pure: no React, no server code.

/** Placeholders the customer can put in the message; filled per guest when sharing. */
export const SHARE_PLACEHOLDERS = [
  { token: '{nama_tamu}', label: 'Nama tamu' },
  { token: '{tautan}', label: 'Tautan undangan' },
  { token: '{mempelai}', label: 'Nama mempelai' },
] as const

export const SHARE_MESSAGE_MAX_LENGTH = 1000

export type ShareTemplate = { id: string; label: string; text: string }

/** Built-in starting points. The customer picks one and edits it freely. */
export const SHARE_TEMPLATES: readonly ShareTemplate[] = [
  {
    id: 'formal',
    label: 'Formal',
    text: [
      'Kepada Yth.',
      '{nama_tamu}',
      '',
      'Tanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di acara pernikahan kami.',
      '',
      'Informasi lengkap acara dapat dilihat di:',
      '{tautan}',
      '',
      'Merupakan kebahagiaan bagi kami apabila Anda berkenan memberikan doa restu.',
      '',
      'Hormat kami,',
      '{mempelai}',
    ].join('\n'),
  },
  {
    id: 'santai',
    label: 'Santai',
    text: [
      'Hai {nama_tamu},',
      '',
      'Ada kabar bahagia: kami akan menikah! Kami ingin sekali kamu ikut merayakannya.',
      '',
      'Detail acaranya ada di sini:',
      '{tautan}',
      '',
      'Sampai jumpa di hari bahagia kami.',
      '{mempelai}',
    ].join('\n'),
  },
  {
    id: 'islami',
    label: 'Islami',
    text: [
      "Assalamu'alaikum Warahmatullahi Wabarakatuh",
      '',
      'Kepada Yth.',
      '{nama_tamu}',
      '',
      'Dengan memohon rahmat dan rida Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami.',
      '',
      'Informasi lengkap acara:',
      '{tautan}',
      '',
      'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
      '',
      "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
      '',
      'Kami yang berbahagia,',
      '{mempelai}',
    ].join('\n'),
  },
  {
    id: 'kristiani',
    label: 'Kristiani',
    text: [
      'Salam sejahtera dalam kasih Tuhan kita Yesus Kristus.',
      '',
      'Kepada Yth.',
      '{nama_tamu}',
      '',
      'Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan turut berbahagia di acara pernikahan kami.',
      '',
      'Informasi lengkap acara:',
      '{tautan}',
      '',
      'Kehadiran dan doa Bapak/Ibu/Saudara/i merupakan berkat bagi kami.',
      '',
      'Tuhan Yesus memberkati.',
      '{mempelai}',
    ].join('\n'),
  },
]

/** Used while the customer has not saved a message of their own. */
export const DEFAULT_SHARE_TEMPLATE: ShareTemplate = SHARE_TEMPLATES[0] ?? {
  id: 'formal',
  label: 'Formal',
  text: '{tautan}',
}
export const DEFAULT_SHARE_MESSAGE = DEFAULT_SHARE_TEMPLATE.text

const PLACEHOLDER = /\{(nama_tamu|tautan|mempelai)\}/g

/**
 * The message for one guest. Placeholders are filled in one pass, so a guest name that contains
 * "{tautan}" stays text. Without `{tautan}` the link is added at the end: a guest never receives
 * a message without their personal link.
 */
export function renderShareMessage(
  template: string | null,
  values: { guestName: string; link: string; coupleNames: string },
) {
  const text = template ?? DEFAULT_SHARE_MESSAGE
  const filled = text.replace(PLACEHOLDER, (_match, name: string) => {
    if (name === 'nama_tamu') return values.guestName
    if (name === 'mempelai') return values.coupleNames
    return values.link
  })
  return text.includes('{tautan}') ? filled : `${filled.trimEnd()}\n\n${values.link}`
}
