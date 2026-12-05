# NNNN: Use Better Auth for authentication

- **Date:** 2026-12-06
- **Status:** Accepted (Yato, 2026-12-06)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** [Hash passwords in the browser with a server-side pepper](./draft-hash-passwords-in-the-browser-with-a-server-side-pepper.md), ADR 0001 and 0003 (onboarding; not yet in the repo)

## Context

M1 needs authentication for two roles (admin, customer) on Cloudflare Workers + D1 + Drizzle with TanStack Start. Customers are provisioned by the admin; there is no public sign-up and no email provider in the pilot. Writing sessions, CSRF protection, token handling and role checks by hand is security-sensitive work we would have to design and test ourselves.

Better Auth 1.7.x supports TanStack Start (handler at `/api/auth/$`, `tanstackStartCookies`), a Drizzle adapter for SQLite, an admin plugin (roles, ban, `createUser`, `setUserPassword`) and single-use reset tokens. Every password write/check goes through `emailAndPassword.password.{hash,verify}`, which lets us replace the default hasher (see the related ADR).

## Decision

Use **Better Auth** (`better-auth@1.7.x`) with:

- **Email + password only**, `disableSignUp: true`. Accounts are created by the admin.
- **Admin plugin** with roles `admin` and `customer` (custom role without admin permissions); `ban` is how an account is suspended.
- **Invite and reset links** use Better Auth's reset-password token (single-use, expiring). The link is shown to the admin, who sends it manually (e.g. WhatsApp); no email is sent. Expiry: invite 72 h, reset 1 h (Yato, 2026-12-06). These account links are unrelated to the wedding invitation links guests receive (M4).
- **Sessions:** 7-day expiry, refreshed daily (`updateAge` 1 day). Cookie cache **off**, so suspension and sign-out take effect immediately.
- **Rate limiting** on auth endpoints with `storage: 'database'` (D1), client IP from `cf-connecting-ip`; sign-in limited to ~5 attempts per minute per IP. Revisit with the M9 rate-limit decision.
- **Telemetry** explicitly disabled. `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` set explicitly (secret via `.dev.vars` locally and `wrangler secret` in production).
- Server-side guards (`requireAdmin`, `requireCustomer`, `requireOwnership`) read the session with `auth.api.getSession({ headers })`; route guards are never the only check.

## Alternatives Considered

- **Hand-written auth:** rejected. It does not reduce CPU cost (that comes from password hashing, not the library) and moves sessions, CSRF and token security into our own code.
- **Google sign-in:** deferred to the commercial phase (Yato, 2026-12-06); not wanted while Temukala runs on a subdomain.
- **Passkeys:** rejected for the pilot because the login experience is unfamiliar to the target users.

## Consequences

- **Positive:** less security code of our own; admin operations (create, suspend, set password) needed in M5 come ready-made; documented TanStack Start integration.
- **Negative / Trade-offs:** dependency on Better Auth's release cadence; its schema (user, session, account, verification, rateLimit) becomes our first migration; capturing the reset URL for the admin instead of emailing it is not a documented Better Auth pattern and must be covered by tests; D1-backed rate limiting adds a write per auth request.
