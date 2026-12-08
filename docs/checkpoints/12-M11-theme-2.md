# 12 · M11 — Theme #2

- **Status:** 🔵 In progress · branch `feat/m11-theme-2`
- **Lane:** B (no DB schema) · **Depends on:** M4

## Context (Yato, 2026-12-08)
Invitations from the couple and from their parents often need a different look and different wording ("selera tulisan anak muda dan orang tua sering berbeda"). Parents get their own customer account (option 2: no code change; admin creates a second customer, e.g. `/anin-adit-keluarga`). M11 gives them a second theme and editable wording. Copying content from the couple's invitation is a possible follow-up (M11a), not part of M11.

## Expected output
- **Theme #2 "Elegan"**: formal and elegant (dark green with soft gold, serif headings, thin ornamental lines, symmetric layout), usable by couples and parents. Same content contract, same cover/open behaviour, music, RSVP and wishes slots as "Klasik". Selectable in the editor and the admin.
- **Editable wording** for both themes (new optional content fields, older content stays valid, no DB migration):
  - salam & kata pengantar at the start of the invitation;
  - "Kami yang berbahagia" + the names of who invites (the couple, or e.g. "Keluarga Bapak … & Ibu …") at the end.
- **Built-in templates** for that wording: Formal, Santai, Islami, Kristiani (pick, then edit).

## Decisions (Yato, 2026-12-08)
1. Parents' invitations: separate customer account (option 2).
2. Theme #2 style: formal elegant.
3. Editable text: opening + who invites (section headings stay with the theme).
4. Built-in templates for that text.

Note: Theme #2 uses the system serif font stack; a custom web font would be a new dependency (needs approval).

## Tasks
- [ ] Content contract: optional `words` (opening, hostIntro, hosts) + templates
- [ ] Editor section "Kata pengantar & pengundang" with templates
- [ ] Shared cover/open behaviour extracted for both themes (rule of two)
- [ ] Theme "Elegan" (registry, review page)
- [ ] Both themes render the new wording
- [ ] Tests: older content without `words` still parses/publishes; templates valid; registry ids unique
- [ ] Milestone: Yato UAT on phone + desktop

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`. See `docs/phase-plan.md` §1.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Scope and decisions recorded; branch created | — |
