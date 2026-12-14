# Decision records (ADRs)

Managed with the `decision-record` skill. Drafts are `draft-<slug>.md`; the number is assigned at merge with `.agents/skills/decision-record/scripts/adr.sh number <draft>`.

**0001–0010 are reserved** for the existing product ADRs (written outside this repo, all Accepted). Import them here with their original numbers; new ADRs start at 0011 (`.reserved-until`).

| # | Title | Status |
|---|---|---|
| 0001–0010 | Existing ADRs, not yet imported | Accepted (reserved) |
| 0011 | [Use Better Auth for authentication](0011-use-better-auth-for-authentication.md) | Accepted |
| 0012 | [Hash passwords in the browser with a server-side pepper](0012-hash-passwords-in-the-browser-with-a-server-side-pepper.md) | Accepted |
| draft | [Public invitation availability (single eligibility function)](draft-public-invitation-availability-single-eligibility-function.md) | Accepted (provisional, reconcile with 0002) |
| draft | [Wedding slug policy](draft-wedding-slug-policy.md) | Accepted (provisional, reconcile with 0005) |
| 0013 | [Onboarding resumes unfinished customers instead of relying on compensation alone](0013-onboarding-resumes-unfinished-customers.md) | Accepted |
| 0014 | [Media uploads with presigned R2 URLs, verified on confirm, served immutable](0014-media-uploads-presigned-urls-and-immutable-serving.md) | Accepted |
| 0015 | [Guest personal links use a random key with a decorative name](0015-guest-personal-links-random-key.md) | Accepted |
| 0016 | [Rate-limit public RSVP with the Workers Rate Limiting binding](0016-rsvp-rate-limit-workers-binding.md) | Accepted |
| 0017 | [Rate-limit public wishes by sender (IP on the general link)](0017-wishes-rate-limit-by-sender.md) | Accepted |
| 0018 | [Invitation themes may self-host up to two web fonts](0018-theme-web-fonts.md) | Accepted |
| 0019 | [Themes may also self-host a licensed font file from the repo](0019-theme-licensed-font-files.md) | Accepted |
| draft | [Rate-limit public reads per address; cache media files at the edge](draft-public-read-rate-limit.md) | Accepted (number at merge) |
