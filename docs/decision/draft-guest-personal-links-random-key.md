# NNNN: Guest personal links use a random key with a decorative name

- **Date:** 2026-12-08
- **Status:** Accepted (Yato, 2026-12-07; UAT 2026-12-08)
- **Supersedes:** None
- **Superseded by:** None
- **Related:** ADR 0006 / 0007 (guest links and RSVP; not in the repo yet, reconcile when imported), draft "Public invitation availability (single eligibility function)", PRD §9 (Guest & RSVP), CUS-07, PUB-02, AC-06, AC-09, `docs/checkpoints/09-M8-guests-share.md`

## Context

Customers share one personal link per guest (PRD CUS-07). The link shows the guest's name on the cover (PUB-02), and from M9 it is what lets that guest answer the RSVP. The PRD forbids treating a readable guest slug as a credential (AC-09: guessing another guest's link must not authorize an RSVP) and asks for no public guest directory. Guests share names, customers fix typos, and sometimes a link is forwarded to the wrong person and must be replaced.

## Decision

- **Link format:** `/<wedding slug>/<name part>-<public id>`, e.g. `/anin-adit/budi-santoso-k7fq2xp9m3`.
- **Only the public id identifies the guest.** It is 10 characters from a 32-letter alphabet without i, l, o, u (50 random bits, `crypto.getRandomValues`), unique per invitation (`UNIQUE (invitation_id, public_id)`). The name part (slugified, cut at 40 characters) is decoration: it is ignored on lookup, so duplicate names are fine and renaming a guest keeps the link working.
- **Lookup order:** the public page first runs the single eligibility function for the wedding slug; only an available invitation looks up the key, and only among that invitation's guests that are not archived. Unknown, malformed, archived, replaced, and other invitations' keys all render the general invitation without a name, so the page never tells whether a guest exists.
- **Replacing a link** ("Buat tautan baru") gives the guest a new public id; the old link stops personalizing. Archiving does the same until the guest is restored.
- **Privacy:** the guest name is never in page metadata or social previews (brand §08), no phone numbers are stored (WhatsApp opens with the message; the customer picks the contact), and guest changes are not written to the audit log.
- **RSVP (M9)** will rely on the same public id as the guest's credential, with rate limiting decided in M9.

## Alternatives Considered

- **Random key only** (`/anin-adit/k7fq2xp9m3`): simplest and no name in the URL, but less personal when shared; Yato preferred the readable name.
- **Readable guest slug plus a separate RSVP token** (`/anin-adit/budi-2?t=…`): tidy URL, but two secrets per guest, suffix bookkeeping for duplicate names, and a guessable display slug.
- **Globally unique public id:** not needed; every lookup is already scoped to one invitation.

## Consequences

- Links are long but unguessable; forwarding a link forwards the guest's identity (accepted for the pilot; "Buat tautan baru" is the remedy).
- Duplicate names and renames need no special handling.
- A public id collision inside one invitation is refused by the UNIQUE index and surfaces as a retryable error; with 50 bits per invitation it is not expected.
- The name in the URL is visible to anyone the link is shared with (PRD: guest names in URLs are not private).
