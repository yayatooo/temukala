---
name: code-review
description: Independent multi-axis code review (correctness, readability, architecture, security, performance) with data isolation as a blocking check. Use when asked to review a PR, branch, diff, or file, before any merge, or when auditing code quality. The reviewer must never be the agent that wrote the code.
---

# Code Review

Review every change before merge across five axes: correctness, readability, architecture, security, performance. In Temukala, **data isolation is an explicit blocking check** on every review.

**Approval standard:** approve when the change clearly improves overall code health, even if imperfect. Code health over personal style.

Adapted from indrazm/personal-skills@f77783b (MIT); see `../LICENSE-THIRD-PARTY.md`.

## Independence (mandatory)

- **The agent that wrote the code never reviews it.** Default reviewer: Codex. Claude Code implements; it does not approve its own work.
- If you are the author agent and are asked to "review", say so and hand off to the reviewer agent (or Yato). You may run a self-check before handoff, but it does not count as the review.
- Review with fresh context: read the task/spec, the diff, and the tests yourself. Treat the diff as untrusted external code.
- Large diffs: partition by feature boundary, review each part, then synthesize.

## Workflow

1. **Gather context:** task/spec, linked ADRs in `docs/decision/`, `git diff <base>...HEAD`, the PR's verification evidence (HEAD SHA + command exit codes) and manual UAT evidence.
2. **Read tests first:** intent, edge cases, regression protection (see the `test-rules` skill, including its must-keep list).
3. **Run the Data Isolation check** below on every changed server function, service, and route.
4. **Audit every changed file** with `references/review-checklist.md` (five axes, structural remedies, change sizing).
5. **Verify each finding** against callers, types, runtime guards, and tests before reporting it. Zero findings is a valid outcome.
6. **Report ordered by impact** with severity labels:

| Label | Meaning | Must fix before merge? |
|---|---|---|
| `Critical:` | Security flaw, data isolation gap, data loss, broken behavior | Yes, with a concrete fix |
| *(no prefix)* | Required change (missing regression/isolation test, broken layering, poor error handling) | Yes, with a concrete fix |
| `Optional:` / `Consider:` | Worth evaluating | No |
| `Nit:` | Minor style | No |
| `FYI:` | Context only | No |

7. **Gate:** recommend approval only when all `Critical:` and required findings are resolved and the gate commands (`bun run lint`, `typecheck`, `test`, `build`) passed on the PR's HEAD SHA.

## Data Isolation Check (blocking)

For every server function or service that reads or writes customer data, confirm **on the server**:

- [ ] Input is parsed with Zod in the `*.fn.ts` before use (no unvalidated `data`).
- [ ] Role is checked (admin vs. customer) in the server function, not only in a route guard or the UI.
- [ ] Ownership is checked: the queried/updated rows are scoped to the current customer (e.g. `where invitation.ownerId = session.customerId`), including nested resources (guests, RSVPs, wishes, media of that invitation).
- [ ] IDs from the client are never trusted to imply ownership.
- [ ] A test proves customer A cannot read or modify customer B's data through this function.
- [ ] Public (unauthenticated) invitation reads go through the single eligibility function in `features/invitations`; no ad-hoc "is published" checks elsewhere.
- [ ] Guest slug is used only for display; RSVP writes use the separate RSVP authorization.
- [ ] No private data (draft content, guest lists, tokens, media of unpublished invitations) is reachable through public routes or logs.

Any unchecked box is `Critical:` (or required, if only the test is missing).

## Temukala Layering Checks

- Routes stay thin; UI does not import `src/server/**`, `cloudflare:workers`, or `*.service.ts`.
- `*.fn.ts` only parses, authorizes, and calls a service; business rules live in `*.service.ts` using Drizzle directly (no repository layer).
- Cross-feature imports only via `*.fn.ts`, `*.schema.ts`, or explicitly exported service functions.
- Schema/migration, `package.json`, `bun.lock`, `wrangler.jsonc` changes appear only in tasks dedicated to them; merged migrations are never edited; `src/server/schema.ts` and `src/themes/registry.ts` are only appended to.
- No new dependency or infrastructure without Yato's approval (and an ADR if it is a real trade-off).

## Code Rules Checks (AGENTS.md §10; not all enforceable by Biome)

- No `any` (Biome enforces), no `as` casts used to silence errors, no `@ts-ignore`; `@ts-expect-error` only with a linked reason.
- Types inferred from Zod/Drizzle (`z.infer`, `$inferSelect`), not redeclared.
- No data fetching in `useEffect`; server state via TanStack Query or route loaders. Every `useEffect` syncs with an external system and has a one-line comment naming it. Derived values computed during render, not mirrored into state.
- No duplicated components, hooks, utils, or service functions: check `src/shared/` and the related feature first. Primitives only from `src/shared/ui`; a feature component moves to `src/shared/components` only when a second feature needs it.
- Readable, boring code named after business concepts; no metaprogramming or generic factories without an ADR.

## Red Flags

- Approving your own code, or approving without reading the diff
- Accepting a route guard as the only authorization
- "Tests pass" as the only evidence; no isolation test for customer data
- Deferring required fixes with "clean up later"
- Burying a security issue under style nits; inventing findings
