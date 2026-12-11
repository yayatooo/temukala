/**
 * Slugs customers may never use as a wedding slug, because they collide with app routes
 * or static assets (PRD §10: `admin`, `dashboard`, `api`; plus `/themes`, `/login`, `/invite`
 * (M1 account links), `/preview`, Vite's built `/assets`, and the static `/brand` and `/demo`
 * files served from `public/`). `review` stays reserved: the review pages existed until M12.
 * The last group is reserved ahead of launch pages (P13: legal, help, pricing), so no customer
 * takes them first. `src/shared/reserved-slugs.test.ts` fails when a new top-level route or
 * `public/` folder is missing here.
 *
 * TODO(ADR-0005): ADR 0005 (slug policy) was not available when this was written.
 * Align this list and the slug rules with it.
 */
export const RESERVED_SLUGS = [
  'admin',
  'api',
  'assets',
  'brand',
  'dashboard',
  'demo',
  'invite',
  'login',
  'preview',
  'review',
  'themes',
  // Launch and marketing pages (P13).
  'about',
  'bantuan',
  'blog',
  'contact',
  'faq',
  'harga',
  'help',
  'kebijakan',
  'kontak',
  'pricing',
  'privacy',
  'privasi',
  'syarat',
  'tentang',
  'terms',
] as const

export type ReservedSlug = (typeof RESERVED_SLUGS)[number]

/** Longest text accepted by the admin search fields (also enforced by the list schemas). */
export const SEARCH_QUERY_MAX_LENGTH = 100
