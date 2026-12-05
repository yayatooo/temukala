/**
 * Slugs customers may never use as a wedding slug, because they collide with app routes
 * or static assets (PRD §10: `admin`, `dashboard`, `api`; plus the proposed `/themes`,
 * `/login`, and Vite's built `/assets`).
 *
 * TODO(ADR-0005): ADR 0005 (slug policy) was not available when this was written.
 * Align this list and the slug rules with it.
 */
export const RESERVED_SLUGS = ['admin', 'api', 'assets', 'dashboard', 'login', 'themes'] as const

export type ReservedSlug = (typeof RESERVED_SLUGS)[number]
