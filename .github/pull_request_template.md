## Summary

<!-- What changed and why. Key trade-offs. Link the task/issue. -->

## Linked ADRs

<!-- docs/decision/NNNN-....md, or draft-<slug>.md for new drafts (numbers are assigned at merge). "None" if not applicable. -->

## Verification evidence

<!-- From .agents/skills/verify-and-pr/scripts/verify.sh on the final commit. Re-run after any new commit. -->

- HEAD SHA:
- Base ref / changed files:

| Command | Exit code |
|---|---|
| `bun run lint` | |
| `bun run typecheck` | |
| `bun run test` | |
| `bun run build` | |
| `bun run db:migrate:local` (only if migrations/schema changed) | |

## Manual UAT evidence

<!-- Required for any user-facing change. No Playwright: record what you did. Otherwise write "Not applicable" and why. -->

- Device / OS / browser:
- Steps:
  1.
- Observed result:
- Screenshots:

## Data isolation

<!-- For server functions touching customer data: Zod parse + role + ownership on the server, and the cross-tenant test that proves it. "Not applicable" otherwise. -->

## Risk / rollback

<!-- Blast radius, migration reversibility, how to roll back (see docs/runbook.md). -->
