---
name: verify-and-pr
description: Commit-bound verification gate and pull request workflow. Runs bun run lint, typecheck, test, build (+ db:migrate:local when migrations change) on the final HEAD via scripts/verify.sh, then writes an evidence-backed PR with manual UAT evidence. Use after finishing an implementation or fix, before pushing or opening/updating a PR, or when asked whether a branch is ready to ship.
---

# Verify and PR

Never claim a change works, and never open a PR, without observed command output tied to the exact `HEAD` SHA.

Adapted from indrazm/personal-skills@f77783b `changes-verification` + `create-pr` (MIT); see `../LICENSE-THIRD-PARTY.md`.

## 1. Verify (mandatory gate)

Commit all work first: the gate runs on the final commit, not on a dirty tree.

```bash
bash .agents/skills/verify-and-pr/scripts/verify.sh --discover-only   # git state, changed files, scripts
bash .agents/skills/verify-and-pr/scripts/verify.sh --strict          # runs the default gate
```

Default gate (when no `--cmd` is given), each must exit `0`:

| Command | Notes |
|---|---|
| `bun run lint` | Biome, including UI → server import restrictions |
| `bun run typecheck` | Regenerates route tree + binding types, then `tsc --noEmit` |
| `bun run test` | Vitest in the Workers runtime (local D1/R2) |
| `bun run build` | Production build |
| `bun run db:migrate:local` | Added automatically when `migrations/`, `*.table.ts`, or `src/server/schema.ts` changed |

Add targeted commands with repeatable `--cmd` only when needed (e.g. `--cmd "bun run test src/features/rsvp"`); passing any `--cmd` replaces the default list, so include the four gate commands too.

`verify.sh` writes `.verification-receipt.json` (git-ignored) with the HEAD SHA, changed files, commands, and exit codes. Any new or amended commit invalidates it: re-run on the final commit.

Optional hard enforcement:

```bash
cp .agents/skills/verify-and-pr/scripts/pre-push-hook.sh .git/hooks/pre-push && chmod +x .git/hooks/pre-push
```

Never bypass hooks with `--no-verify`. On failure: stop, fix the root cause (the `debugging` skill), commit, re-run everything.

## 2. Manual UAT (when the change touches a user journey)

There is no Playwright. For UI or journey changes, test in a real browser against `bun run dev` (and mobile viewport/device for public invitation or RSVP changes) and record:

- device / OS / browser
- steps performed
- observed result (and expected result if different)
- screenshots where they add information

If the change has no user-facing effect, write "Not applicable" and say why.

## 3. Hygiene before the PR

- Clean tree (`git status --short` empty), branch up to date with `main`.
- `git diff --stat main...HEAD`: aim for ~100–300 changed lines. Over ~1000, or unrelated refactors mixed in → propose a split.
- No debug logs, temp files, or unrelated edits.
- Hotspots: schema/migrations, `package.json`, `bun.lock`, `wrangler.jsonc` change only in dedicated tasks.
- Independent review happens before merge (the `code-review` skill, by an agent other than the author).

## 4. Open the PR

Use `.github/pull_request_template.md`. Fill every section:

- **Summary:** what changed and why, key trade-offs.
- **Linked ADRs:** `docs/decision/…` (drafts by draft filename; numbers are assigned at merge).
- **Verification evidence:** HEAD SHA from the receipt, each command with its exit code, base ref, changed-file count.
- **Manual UAT evidence:** as in step 2.
- **Risk / rollback:** blast radius, migration reversibility, how to roll back.

Title: short, imperative, specific (`fix(rsvp): prevent double-counted responses on retry`). Never "Fix bug" / "Update code".

Push only the feature branch (`git push -u origin <branch>`), never directly to `main`, and never force-push a shared branch without explicit confirmation. Open with `gh pr create --base main --title "..." --body-file <file>` and return the PR URL plus a short summary of verified checks.

## Red Flags

- "Tests pass" without a receipt for the current HEAD
- Running the gate, then committing again without re-running
- Skipping `typecheck` or `build` because "only tests changed"
- PR without manual UAT evidence for a user-facing change
- Retrying, skipping, or weakening a check to get green
