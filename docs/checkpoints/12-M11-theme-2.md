# 12 · M11 — Theme #2

- **Status:** ✅ Done · merged to `main`
- **Lane:** B (no DB schema) · **Depends on:** M4

## Context (Yato, 2026-12-08)
Invitations from the couple and from their parents often need a different look and different wording ("selera tulisan anak muda dan orang tua sering berbeda"). Parents get their own customer account (option 2: no code change; admin creates a second customer, e.g. `/anin-adit-keluarga`). M11 gives them a second theme and editable wording. Copying content from the couple's invitation is a possible follow-up (M11a), not part of M11.

## Expected output
- **Theme #2 "Elegan"**: formal and elegant (dark green with soft gold, serif headings, thin ornamental lines, symmetric layout), usable by couples and parents. Same content contract, same cover/open behaviour, music, RSVP and wishes slots as "Klasik". Selectable in the editor and the admin.
- **Editable wording** for both themes (new optional content fields, older content stays valid, no DB migration):
  - salam & kata pengantar at the start of the invitation;
  - "Kami yang berbahagia" + the names of who invites (the couple, or e.g. "Keluarga Bapak … & Ibu …") at the end.
- **Built-in templates** for that wording: Formal, Santai, Islami, Kristiani (neutral, for the couple or anyone) and "Dari orang tua" (speaks for the parents; goes with "Yang mengundang"). Pick, then edit.

## Decisions (Yato, 2026-12-08)
1. Parents' invitations: separate customer account (option 2).
2. Theme #2 style: formal elegant.
3. Editable text: opening + who invites (section headings stay with the theme).
4. Built-in templates for that text.

Note: Theme #2 uses the system serif font stack; a custom web font would be a new dependency (needs approval).

## Tasks
- [x] Content contract: optional `words` (opening, hostIntro, hosts) + templates
- [x] Editor section "Kata pengantar & pengundang" with templates
- [x] Shared cover/open behaviour extracted for both themes (rule of two)
- [x] Theme "Elegan" (registry, review page)
- [x] Both themes render the new wording
- [x] Tests: older content without `words` still parses/publishes; templates valid; registry ids unique
- [x] Milestone: Yato UAT on phone + desktop

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Scope and decisions recorded; branch created | — |
| 2026-12-08 | Implemented: optional `words` + templates, shared cover hook, theme Elegan, editor section | 0c66880, 65fc28d, 6455515 |
| 2026-12-08 | Code review approved (required: a fallback test that could not fail; checkpoint); UI audit fixes: neutral templates + "Dari orang tua", multi-line intro/hosts (intro up to 200 chars for a closing salam), signature shown without a closing message, opening next to the couple, Elegan cover without overflow, color-scheme dark, serif display font, focus rings on dark themes; mutation checks 10/10 killed | d24e98f |
| 2026-12-08 | Re-review of d24e98f: serif override and short-screen cover frames fixed (plus intro-only signature test, Islami wording, one ornament, focus on the chosen template); re-review approved | 4792bf9 |
| 2026-12-08 | Yato UAT passed; strict gate green; merged to `main` (no ADR: optional content field, no schema version change) | merge commit |
