// Page metadata for the public marketing pages (M12): title, description, Open Graph with the
// brand image (absolute URL: messaging apps ignore relative ones).
import { SITE_DESCRIPTION } from './landing-content'

export function marketingHead(input: {
  title: string
  description?: string
  /** Absolute origin: messaging apps ignore relative image links. */
  siteUrl: string
  path: string
}) {
  const description = input.description ?? SITE_DESCRIPTION
  const base = input.siteUrl
  return {
    meta: [
      { title: input.title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'id_ID' },
      { property: 'og:site_name', content: 'Temukala' },
      { property: 'og:title', content: input.title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: `${base}${input.path}` },
      { property: 'og:image', content: `${base}/og-brand.png` },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: 'Temukala — Setiap temu, punya cerita.' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }
}
