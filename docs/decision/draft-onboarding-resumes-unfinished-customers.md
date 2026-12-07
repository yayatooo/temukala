# NNNN: Onboarding resumes unfinished customers instead of relying on compensation alone

- **Date:** 2026-12-07
- **Status:** Accepted (Yato, 2026-12-07, option 2 of the M5a task)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** M5a task (`docs/checkpoints/06a-M5a-onboarding-idempotent.md`), migration 0004 (unique `invitation.owner_id`), ADR 0012 (email salts the password key)

## Context

Admin onboarding (`createCustomerWithInvitation`) writes in two systems that cannot share one D1 batch: Better Auth creates the account, then our batch inserts the invitation. When the second step failed, M5 deleted the new account (compensation). If that delete also failed, or the Worker stopped between the two steps, an *unfinished customer* remained: an account without an invitation. Retrying then failed with "email already registered" and the admin had no way out in the UI. Compensation narrows that window but never closes it: it is a second write to the database that just failed.

## Decision

- **Classify the email from facts in the database** (`classifyOnboardingTarget`), never from a stored status column:
  - `new`: no account with this email → normal onboarding.
  - `resume`: a customer account with **no invitation, no password and not suspended** → continue with that account.
  - `taken`: an admin account, a customer that already has an invitation, a suspended customer, or a customer with a password but no invitation → refused with a specific message; nothing is written. A retry never lifts a suspension.
- **Resume** writes, in one batch: the latest name from the form, the invitation, `invitation.created` and `customer.created` (`metadata.resumed = true`). The latest form input (name, slug, theme, access end) wins; nothing was stored by the earlier attempt.
- **The onboarding audit entry is in the same batch as the invitation** (for new customers too), so an invitation never exists without it. Only the activation link is created afterwards; if it fails, the admin creates one from the customer page.
- **Compensation only for an account this request created**, best effort: if the delete fails it is logged (ids only) and the original error is returned. The leftover account is resumed by the next attempt. A resumed account is never deleted.
- **Races are settled by UNIQUE constraints** (`user.email`, `invitation.owner_id`, `invitation.slug`), not by the pre-checks, which only exist for clear messages. D1 has no interactive transactions, so a check-then-write in the app always leaves a gap. The losing request gets "Onboarding customer ini baru saja diproses" instead of a server error. `ON DELETE RESTRICT` on `invitation.owner_id` also stops a losing request from deleting an account that already owns the winner's invitation.

## Alternatives Considered

- **Compensation only (M5):** rejected; a failed clean-up left the admin stuck.
- **A stored `onboarding_status` column:** rejected; it is updated in the same steps that can fail, so it breaks exactly in the case it should handle.
- **An idempotency key per request:** not needed; the email is already a natural idempotency key here.
- **A clean-up job for unfinished accounts:** not needed in the pilot (they cannot sign in: no password, no link).

## Consequences

- Retrying a failed onboarding always works for unfinished customers, including after a Worker crash between the two steps.
- Order of checks: classify the email first, then the slug, so a repeated submit hears "already onboarded" instead of "slug taken".
- Accepted tiny windows (between classification and the resume batch): if an admin suspends the account meanwhile, the invitation is still created but the ban stays; if another request removes the unfinished account meanwhile, the insert fails on the foreign key and the admin sees "baru saja diproses".
- An unfinished customer is invisible in the customer list as such (no badge); it shows as "Belum aktivasi" without an invitation until resumed. Revisit if UAT shows it is needed.
- Tests: `customers.onboarding-resume.test.ts` (classification, resume, double submit) and `customers.onboarding-race.test.ts` (clean-up, failed clean-up via a SQLite trigger, resume never deletes).
