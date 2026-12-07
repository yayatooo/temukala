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

As admin, open `/admin/customers/new` and fill in name, email, invitation address (slug), theme and
optionally the last day of pilot access (WIB). Copy the activation link shown once and send it to
the customer (e.g. WhatsApp); it works once, for 72 hours. Lost or expired? Open the customer and
use "Buat link aktivasi" (or "Buat link atur ulang" once they have a password). The email cannot be
changed later, so check it before creating.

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
invitation (what a failed onboarding leaves behind). Onboard that email in `/admin/customers/new`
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

Check: `curl https://<worker-url>/api/health` returns `{"status":"ok","db":"ok"}`.

Rollback to a previous version:

```sh
bunx wrangler deployments list
bunx wrangler rollback <version-id>
```

Note: rollback does not revert D1 migrations.

## 6. Custom domain `temukala.craftbygrace.com`

Requires the `craftbygrace.com` zone to be on the same Cloudflare account. Add to
`wrangler.jsonc` (dedicated task, since `wrangler.jsonc` is a hotspot):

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
