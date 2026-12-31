# Runbook

Manual operations for Temukala on Cloudflare. All commands run from the repo root with
`bunx wrangler …` (Wrangler runs on Node; Bun is only the script runner).

## 1. One-time account setup

```sh
bunx wrangler login
bunx wrangler whoami            # confirm the right account
```

## 2. Create the D1 database

```sh
bunx wrangler d1 create temukala
```

Copy the printed `database_id` into `wrangler.jsonc` → `d1_databases[0].database_id`
(replace `00000000-0000-0000-0000-000000000000`). Keep `binding: "DB"` and
`migrations_dir: "migrations"`.

## 3. Create the R2 bucket

```sh
bunx wrangler r2 bucket create temukala-media
```

The bucket name must match `r2_buckets[0].bucket_name` in `wrangler.jsonc` (binding `MEDIA`).

After editing `wrangler.jsonc`, regenerate binding types:

```sh
bun run cf-typegen
```

## 3e. Media uploads (R2 presigned URLs, M6)

The browser uploads files straight to R2 with short-lived signed URLs; the Worker reads, checks
and serves them through the `MEDIA` binding. Two buckets: `temukala-media` (production) and
`temukala-media-dev` (local development, `preview_bucket_name` in `wrangler.jsonc`).

**Local development (once per machine)**

1. Log in, because `bun run dev` uses the dev bucket as a *remote* binding:
   ```sh
   bunx wrangler login
   ```
2. Create the dev bucket:
   ```sh
   bunx wrangler r2 bucket create temukala-media-dev
   ```
3. Allow uploads from the local app (CORS):
   ```sh
   cat > /tmp/temukala-cors-dev.json <<'EOF'
   { "rules": [ { "allowed": { "origins": ["http://localhost:3000"], "methods": ["PUT"], "headers": ["content-type"] }, "maxAgeSeconds": 3600 } ] }
   EOF
   bunx wrangler r2 bucket cors set temukala-media-dev --file /tmp/temukala-cors-dev.json
   ```
4. Cloudflare dashboard → R2 → *Manage API tokens* → create a token with **Object Read & Write**,
   limited to `temukala-media-dev`. Put the values in `.dev.vars` (see `.dev.vars.example`):
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME="temukala-media-dev"`.
5. Restart `bun run dev`.

Tests never need any of this: they use a local bucket (`remoteBindings: false` in `vitest.config.ts`).

**Production**

- CORS on `temukala-media` with the production origin (e.g. `https://temukala.craftbygrace.com`).
- A separate API token limited to `temukala-media`, then:
  ```sh
  bunx wrangler secret put R2_ACCOUNT_ID
  bunx wrangler secret put R2_ACCESS_KEY_ID
  bunx wrangler secret put R2_SECRET_ACCESS_KEY
  bunx wrangler secret put R2_BUCKET_NAME   # temukala-media
  ```
- `R2_BUCKET_NAME` must be the bucket of the `MEDIA` binding, or confirmed uploads are never found.

## 3b. Secrets (auth)

Local development: `cp .dev.vars.example .dev.vars` and fill in random values
(`openssl rand -base64 48`). `.dev.vars` is git-ignored.

Production (once per environment):

```sh
bunx wrangler secret put BETTER_AUTH_SECRET   # random, >= 32 chars
bunx wrangler secret put BETTER_AUTH_URL      # https://temukala.craftbygrace.com
bunx wrangler secret put PASSWORD_PEPPER      # random, >= 32 chars; back it up safely
bunx wrangler secret put ADMIN_SETUP_TOKEN    # random, >= 32 chars; only for the first admin
```

`PASSWORD_PEPPER` is part of every stored password hash: losing or changing it means every
user needs a new reset link. Store a copy in a password manager.

**Every production setting is a secret, never a dashboard "Variable".** `wrangler deploy` (also
the one Workers Builds runs on every push to `main`) makes the Worker match `wrangler.jsonc`, and
`wrangler.jsonc` has no `vars`: plain-text variables added in the dashboard are **deleted** by the
next deploy. Secrets are kept. This took production down on 2026-12-18 (section 5, "CI deploys").
Check the names after any change (values are never shown):

```sh
bunx wrangler secret list
# BETTER_AUTH_SECRET, BETTER_AUTH_URL, PASSWORD_PEPPER,
# R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME
# (+ ADMIN_SETUP_TOKEN only until the first admin exists)
```

## 3c. First admin (once)

After deploying with `ADMIN_SETUP_TOKEN` set:

```sh
curl -X POST https://temukala.craftbygrace.com/api/setup/admin \
  -H "authorization: Bearer <ADMIN_SETUP_TOKEN>" \
  -H "content-type: application/json" \
  -d '{"email":"you@example.com","name":"Your Name"}'
```

The response contains `inviteUrl` (valid 72 h, single use). Open it, set your password, then
sign in at `/login`. The endpoint refuses once an admin exists. Remove the secret afterwards:

```sh
bunx wrangler secret delete ADMIN_SETUP_TOKEN
```

Locally, use `http://localhost:3000` and the token from `.dev.vars`.

**If setup fails halfway** (the admin row was created but no invite link came back, e.g. a D1
error while writing the audit entry), every retry answers 409 `admin_exists`. Recover by
removing the half-created admin, then call the endpoint again:

```sh
bunx wrangler d1 execute DB --remote --command "DELETE FROM user WHERE email = 'you@example.com' AND id NOT IN (SELECT user_id FROM account)"
```

The condition only matches an admin that never set a password. Audit entries are kept.

## 3c-2. Onboarding a pilot customer

As admin, open **Customer → Tambah customer** (a dialog on `/admin/customers`) and fill in name, email, invitation address (slug), theme and
optionally the last day of pilot access (WIB). Copy the activation link shown once and send it to
the customer (e.g. WhatsApp); it works once, for 72 hours. Lost or expired? Open the customer and
use "Buat tautan aktivasi" (or "Buat tautan atur ulang" once they have a password). The email cannot be
changed later, so check it before creating.

## 3c-3. Deleting a customer's invitation data (on request, D11)

During the pilot, invitation data is kept until the customer asks for it to be deleted. As
admin, open the customer → **Hapus data undangan**, type the invitation address and confirm.
This permanently deletes guests, RSVPs, wishes, media files (R2 too) and the content; the
account and address stay as an empty draft. The audit log records it with counts only. To also
end their access, suspend the account afterwards (suspending first also avoids a race with an
upload in progress). Tell the customer honestly: media files can still be served from a
Cloudflare data centre's cache for up to a day, and browsers that already loaded them may keep
their copy (the URLs are random and unguessable). If R2 deletion fails, the Worker log lists the
leftover keys (`Invitation data:`).

## 3d. Local dev accounts (manual testing)

Local only. With `bun run dev` running (and migrations applied with `bun run db:migrate:local`):

```sh
bun run db:seed:local
```

| Email | Password | Role |
|---|---|---|
| `admin@temukala.test` | `admin-temukala-123` | admin |
| `customer@temukala.test` | `customer-temukala-123` | customer |

Re-running resets their passwords, roles and suspension. The endpoint (`POST /api/dev/seed`)
exists only in dev builds and needs `ADMIN_SETUP_TOKEN`; production builds answer 404 and do
not contain the seed code. Never use these accounts or passwords outside local development.

The same command recreates one sample invitation per public state (event dates relative to
today, so they stay valid):

| URL | Expected |
|---|---|
| `/anin-adit` | Invitation shown (owned by `customer@temukala.test`) |
| `/contoh-draf` | "Undangan belum tersedia" (draft) |
| `/contoh-ditangguhkan` | "Undangan belum tersedia" (suspended) |
| `/contoh-berakhir` | "Undangan ini sudah berakhir" (link expired) |

It also recreates `onboarding-tertunda@temukala.test`: a customer account without password or
invitation (what a failed onboarding leaves behind). Onboard that email with **Tambah customer** on `/admin/customers`
to see the onboarding resume.

## 4. Migrations

Generate SQL from the Drizzle schema (writes to `migrations/`):

```sh
bun run db:generate
```

Apply locally (Miniflare state in `.wrangler/`):

```sh
bun run db:migrate:local
```

Apply to the remote (production) D1 — only after the migration is merged to `main`:

```sh
bunx wrangler d1 migrations list DB --remote
bunx wrangler d1 migrations apply DB --remote
```

Never edit a migration that is already merged or applied remotely; add a new one.

## 5. Deploy

```sh
bun run lint && bun run typecheck && bun run test && bun run build
bunx wrangler deploy
```

Check: `curl https://<worker-url>/api/health` returns `{"status":"ok","db":"ok"}`. On a failure
it answers 503 with `{"status":"error","db":"error"}` only; the cause is in the Worker logs.

Also check the security headers (src/server/security-headers.ts). The full CSP is report-only for
the pilot: open a few pages with the browser console and look for "Content-Security-Policy"
reports before enforcing it. Keep Cloudflare Web Analytics and Rocket Loader off for the zone
(they would need `static.cloudflareinsights.com` in the policy).

```sh
curl -sI https://<worker-url>/ | grep -iE "content-security-policy|x-frame|nosniff|referrer|strict-transport"
curl -sI https://<worker-url>/dashboard | grep -i cache-control   # private, no-store
```

### CI deploys (Workers Builds)

Cloudflare Workers Builds is connected to the repo (dashboard → Workers → temukala → Settings →
Build):

- **Production** (branch `main`): build `bun run build`; deploy applies D1 migrations
  (`wrangler d1 migrations apply DB --remote`) then `wrangler deploy`. **Every push or merge to
  `main` deploys to production.**
- **Preview branches: off.** Their default command `wrangler preview` needs a `previews` block in
  `wrangler.jsonc` with preview-only D1, R2 and rate-limit resources, which we do not have.
  Changing the "Previews Base" command did not apply to a branch that had already been built (it
  seems to be copied per branch). Turning previews on is a dedicated config task with its own
  resources; never point previews at production data by accident.

Before merging to `main`: `bunx wrangler secret list` shows every name in section 3b. After the
deploy, check the public pages, sign-in and health:

```sh
for p in / /themes /login /api/health /api/auth/get-session; do
  printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' "https://temukala.craftbygrace.com$p")" "$p"
done
```

**If a deploy breaks production**, roll back first, then fix:

```sh
bunx wrangler deployments list            # find the last good version id
bunx wrangler rollback <version-id> -y    # back to it at 100 %, no build needed
```

A rollback keeps that version's own settings. To add missing secrets without deploying, create a
version, check it, then deploy it:

```sh
bunx wrangler versions secret bulk secrets.json   # {"NAME": "value"}; delete the file afterwards
bunx wrangler versions view <new-version-id>      # every name from section 3b listed
bunx wrangler versions deploy <new-version-id>@100% -y
```

**2026-12-18 incident:** the first CI deploy after production setup (merge of PR #2) deleted
`BETTER_AUTH_URL`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_BUCKET_NAME` (and `ADMIN_SETUP_TOKEN`),
which had been added as dashboard variables. Marketing pages returned 500 (`getSiteUrl` read an
undefined `BETTER_AUTH_URL`); uploads would have failed. Rolled back to the previous version, then
on 2026-12-19 the four values were added as secrets (versions secret bulk) and `main` redeployed.
`ADMIN_SETUP_TOKEN` was not restored (an admin exists).

### Rate-limit bindings

`wrangler.jsonc` declares seven Workers Rate Limiting bindings (ADRs 0016, 0017, 0020). They need no
setup command; `wrangler deploy` creates them. Each `namespace_id` must be unique **within the
Cloudflare account**: if another Worker on the account already uses 1101–1107, change them here
(dedicated task) before the first deploy.

| Binding | Key | Limit |
|---|---|---|
| `RSVP_GUEST_LIMITER` | personal link | 10 / 60 s |
| `RSVP_INVITATION_LIMITER` | invitation | 600 / 60 s |
| `WISH_IP_LIMITER` | IP (/64 for IPv6) | 30 / 60 s |
| `WISH_SENDER_LIMITER` | personal link, or IP on the general link | 5 / 60 s |
| `WISH_INVITATION_LIMITER` | invitation | 600 / 60 s |
| `PUBLIC_PAGE_LIMITER` | IP (/64 for IPv6): opening an invitation, and separately its wish list | 300 / 60 s each |
| `MEDIA_LIMITER` | IP (/64 for IPv6): media files, cache misses only | 1200 / 60 s |

Limits are per Cloudflare location and approximate; they protect quotas, not exact counts.
Media files are also cached per data centre for a day (Cache API). Cloudflare WAF rules can be
added on top later.

### Errors and logs (monitoring, P13)

Workers Logs is on (`observability.enabled` in `wrangler.jsonc`); there is no other monitoring
service.

- **Find errors:** Cloudflare dashboard → Workers & Pages → `temukala` → **Logs**: filter on
  level `error`, or on the messages the app writes (`Onboarding:`, `Media:`,
  `Invitation data:`, `health:`). Uncaught errors appear with their stack (source maps are
  uploaded).
- **Live:** `bunx wrangler tail --status error` while reproducing a problem.
- **Daily check during the pilot:** `/api/health`, then the last 24 h of `error` logs.
- **What logs contain:** the app's own messages carry ids only (no names, emails or tokens).
  Cloudflare also records every request URL, which includes `/invite/<token>` account links
  and guests' personal links (`/<slug>/<name>-<key>`). Only members of the Cloudflare account
  can read logs, and they expire after the plan's retention (a few days on Free). Keep
  account access to the people who need it.

Rollback to a previous version:

```sh
bunx wrangler deployments list
bunx wrangler rollback <version-id>
```

Note: rollback does not revert D1 migrations.

## 6. Custom domain `temukala.craftbygrace.com`

Requires the `craftbygrace.com` zone to be on the same Cloudflare account. Already in
`wrangler.jsonc` (2026-12-14), with the production D1 id:

```jsonc
"routes": [
  { "pattern": "temukala.craftbygrace.com", "custom_domain": true }
]
```

Then deploy again:

```sh
bunx wrangler deploy
```

Alternatively: Cloudflare dashboard → Workers & Pages → `temukala` → Settings →
Domains & Routes → Add → Custom domain → `temukala.craftbygrace.com`.
