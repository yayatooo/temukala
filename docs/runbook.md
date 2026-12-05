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
