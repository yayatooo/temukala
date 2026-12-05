# NNNN: Hash passwords in the browser with a server-side pepper

- **Date:** 2026-12-06
- **Status:** Accepted (Yato, 2026-12-06)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** [Use Better Auth for authentication](./draft-use-better-auth-for-authentication.md)

## Context

Temukala targets the Cloudflare Workers **Free** plan (10 ms CPU per request). Better Auth's default password hash (native scrypt, N=16384, r=16) measured **31 ms hash / 29 ms verify in local workerd** and ~36 ms in Node on an Apple M4 (spike, 2026-12-06). Every login and password set would exceed the Free limit. Any password hash strong enough to resist offline cracking costs tens of milliseconds by design, so the expensive step has to run somewhere other than the Worker. Yato chose to keep email + password and stay on the Free plan.

Pure-JS scrypt (`@noble/hashes`), measured on an Apple M4 as a proxy for the browser: N=2^14/r=8 28 ms, **N=2^15/r=8 54 ms (32 MiB)**, N=2^17/r=8 223 ms (128 MiB). Mid-range phones are roughly 5–10× slower.

## Decision

Split password hashing into an expensive client step and a cheap, keyed server step ("server relief"):

1. **Browser (expensive, slow by design):**
   `key = scrypt(NFKC(password), salt = "temukala/password/v1/" + lowercase(trim(email)), N=2^15, r=8, p=1, dkLen=32)`, hex-encoded (64 chars), computed with `scryptAsync` from `@noble/hashes` so the UI stays responsive. This key is what the client sends to Better Auth as the "password" on sign-in, invite/reset and any password set. The raw password never leaves the device.
2. **Worker (cheap, keyed):** Better Auth `emailAndPassword.password.{hash,verify}` is replaced:
   - Accept only `^[0-9a-f]{64}$`; anything else is rejected (a raw password can never be stored). `minPasswordLength` and `maxPasswordLength` are both set to 64 as a second guard.
   - `hash`: random 16-byte salt, `tag = HMAC-SHA256(PASSWORD_PEPPER, salt || key)` via WebCrypto; store `tk1$<saltHex>$<tagHex>`.
   - `verify`: parse, recompute, compare with `timingSafeEqual` from `node:crypto` (available in Workers via `nodejs_compat`); unknown formats return `false`.
   - A Better Auth `before` hook rejects non-key values on every password endpoint before any user lookup; sign-in answers exactly like a wrong password, so responses never reveal whether an email has an account.
3. **Secret:** `PASSWORD_PEPPER` (≥ 32 random bytes), separate from `BETTER_AUTH_SECRET`; `.dev.vars` locally, `wrangler secret` in production; never logged or committed.
4. **Password policy is enforced in the client** (the server only sees the derived key): minimum 8 characters, maximum 128, normalised with NFKC.
5. Server-side scripts that set passwords (e.g. seeding the first admin) use the same derivation.

The `v1` in the salt and the `tk1` prefix version the scheme so parameters can be raised later.

## Alternatives Considered

- **Workers Paid (~US$5/month) with Better Auth's default scrypt:** simplest and standard; rejected for now to keep the pilot on the Free plan. Remains the fallback if this scheme causes problems.
- **Lower server-side scrypt cost to fit 10 ms:** rejected; far below OWASP guidance with no compensating control.
- **Hand-written auth:** does not change the hashing cost.
- **Passkeys / Google sign-in:** see the Better Auth ADR (UX unfamiliar / deferred).

## Consequences

- **Positive:** server cost per login is an HMAC (microseconds), well inside the Free plan; a database leak alone is useless without the pepper; with database and pepper, an attacker still pays scrypt per guess per user (salted by email); the raw password is never sent, so reuse on other sites is not exposed by Temukala.
- **Negative / Trade-offs:**
  - This is **custom cryptography**: it needs focused tests (format guard, constant-time verify, wrong pepper, raw-password rejection) and an independent security review.
  - Client cost N=2^15/r=8 is below the OWASP scrypt minimum (N=2^17) to stay usable on phones; the pepper compensates when it stays secret.
  - The derived key is password-equivalent for Temukala: TLS and XSS protection on the login page remain essential.
  - Changing a user's email changes the salt, so it requires a new password (admin issues a reset link).
  - Losing or rotating `PASSWORD_PEPPER` invalidates every password (all users need a reset link).
  - Adds `@noble/hashes` as a direct dependency (currently only transitive via Better Auth) and ~0.3–0.5 s of hashing on a mid-range phone at login.
  - Moving to server-side hashing later (e.g. on Workers Paid) needs a migration path keyed on the `tk1` prefix.
