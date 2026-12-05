---
name: test-rules
description: Rules for writing, reviewing, pruning, and de-flaking automated tests so the suite keeps only meaningful, deterministic proof. Use whenever you add, change, review, or delete a test, decide whether something needs a test, fix a flaky test, or plan verification for a feature (including which parts need manual UAT instead).
---

# Test Rules

Keep the suite lean and trustworthy. Every test must protect behavior that matters if it breaks. Delete tests that add noise without catching real regressions.

Adapted from indrazm/personal-skills@f77783b `test-audit` (MIT); see `../LICENSE-THIRD-PARTY.md`.

## Temukala Testing Policy

- **Runner:** Vitest with `@cloudflare/vitest-plugin`. Tests run inside workerd with real local D1/R2 bindings from `wrangler.jsonc`. Run with `bun run test` (never `bun test`).
- **Location:** colocated `*.test.ts` next to the code (`src/features/<feature>/<feature>.service.test.ts`).
- **No Playwright, no browser E2E suite.** Critical user journeys are verified by **manual UAT with recorded evidence** in the PR: device/browser, steps, observed result, screenshots where useful. Do not add Playwright, Cypress, or similar.
- **Prefer real boundaries:** test services and server functions against local D1 (seed inside the test). Do not mock Drizzle or D1 to test logic that lives in SQL.

## Must-Keep Tests (Temukala)

These contracts must always have automated proof. Never delete them; extend them when the rule changes.

| Contract | What the test proves |
|---|---|
| **Tenant isolation** | For every server function that reads/writes customer data: customer A cannot read or modify customer B's invitations, content, guests, RSVPs, wishes, or media, even with B's IDs in the request. |
| **Public eligibility** | The single eligibility function in `features/invitations` returns not-available for draft, suspended, expired, or inactive-account invitations, and available only when all rules pass. Public queries go through it. |
| **Publish validation** | Incomplete or ineligible invitations cannot publish; a valid one can. |
| **RSVP idempotency** | Submitting/updating an RSVP for a guest yields exactly one effective response; retries and updates never double-count. A guest slug alone does not authorize an RSVP write. |
| **Slug policy** | Wedding slug: globally unique, reserved slugs (`RESERVED_SLUGS`) rejected, normalization rules. Guest slug: unique within an invitation, duplicate names get a suffix. |
| **Guest publicId lookup** | Lookup by publicId/slug only resolves guests of the given invitation; cross-invitation combinations expose nothing. |

## Authoring Gate (answer all four before adding or keeping a test)

1. **What critical observable behavior, invariant, or contract does it protect?**
2. **What credible real bug would make it fail?**
3. **Why does existing proof miss it?** One owner at the strongest boundary. Do not replay the same check in a schema unit test and a service integration test unless the second layer adds persistence or authorization risk. Extend existing tables/fixtures instead of duplicating setup.
4. **Does it need a test-only export, flag, or seam with no production caller?** If yes, move the proof to a real boundary.

Also: behavior-preserving refactors and copy edits must never break tests; a regression test must fail before the fix for the intended reason; one bug = one owner test.

## Scope

- **Unit:** pure logic — Zod schemas with real rules, slug normalization, eligibility/lifecycle rules (take `now` as input), validators, parsers.
- **Integration (Workers pool + local D1):** services and server functions — authorization (role + ownership), persistence, idempotency, constraints, migrations.
- **Manual UAT:** full browser journeys (provisioning → edit → publish → share → guest RSVP), mobile rendering, theme visuals, motion.
- Skip: getters, pass-through wrappers, constants, static copy, framework glue, shadcn components.

## Reject or Delete

Full catalog: `references/audit-workflow.md`.

- Static UI copy / heading / label / error-wording assertions; snapshot tests of rendered text
- Change detectors coupled to internal helpers, DOM/CSS structure, or mock call order
- Vacuous tests (no meaningful assertion, mocks implementing the asserted behavior, "renders without crashing")
- Duplicate contracts and copied inventories (mirroring `RESERVED_SLUGS` or config line by line)
- Tests asserting that deleted code is gone — delete the old tests instead
- Test-only production seams

## Retention Bar

Never blindly delete tests that guard: authorization/tenant isolation/privacy; persistence, migrations, constraints; idempotency and concurrency; public route and API contracts; the must-keep list above; real regression tests. A failing baseline test is a potential product bug first.

## Flaky Tests

Read `references/flaky-tests.md`. Use `scripts/find-flaky.sh`:

```bash
bash .agents/skills/test-rules/scripts/find-flaky.sh --scan src
bash .agents/skills/test-rules/scripts/find-flaky.sh --runs 20 -- bun run test path/to/file.test.ts
bash .agents/skills/test-rules/scripts/find-flaky.sh --runs 16 --parallel 4 -- bun run test path/to/file.test.ts
```

Fix the root cause (production race or test isolation). Never add `retry`, inflated timeouts, `sleep`, `.skip`, or `.only`. Delete flaky tests that fail the Authoring Gate instead of stabilizing junk.

For a whole-feature cleanup, follow `references/pruning-campaign.md`.

## Red Flags

- Tests written for coverage percentage
- Asserting static text on screen
- Mocking D1/Drizzle to test a rule that lives in a query
- A server function touching customer data without a cross-tenant test
- Adding Playwright or a browser E2E harness
- Deleting a failing test without checking for a real bug
