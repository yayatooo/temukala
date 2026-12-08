# 09a · M8a — Custom share message & more share targets

- **Status:** ✅ Done · merged to `main`
- **Lane:** A · **Depends on:** M8 · Requested by Yato after M8 UAT (2026-12-08)

## Expected output
- On `/dashboard/guests`, "Atur pesan" opens the message editor: pick a built-in template (Formal, Santai, Islami, Kristiani), edit it freely, insert placeholders `{nama_tamu}`, `{tautan}`, `{mempelai}`, see a preview for one guest, save, or go back to the default.
- One message per invitation, used for every guest. Without `{tautan}` the link is still added at the end, so a guest never gets a message without their link.
- Per guest: WhatsApp (as in M8, now with the saved message), plus "Bagikan ke aplikasi lain" (Instagram, Telegram, …; the device's share sheet, or a copy where the browser has none, e.g. Firefox) and "Salin pesan" in the ⋯ menu.

## Decisions (Yato, 2026-12-08)
1. Customizable message with built-in templates, done in M8a before M9.
2. Instagram: there is no link that opens an Instagram DM with prefilled text, so share through the phone's share sheet (Web Share API) plus "Salin pesan" as the fallback (e.g. desktop).

## Tasks
- [x] Column `invitation.share_message` (migration 0008; null = default template); save/reset for the customer's own invitation
- [x] Message rendering (placeholders, link always present) shared by preview and sharing
- [x] UI: message editor dialog with templates, placeholders and preview; per-guest copy message + share sheet
- [x] Tests: rendering rules, length limit, isolation (a customer only changes their own message)
- [x] Milestone: Yato UAT on phone (Instagram via share sheet) + desktop (step 10, phone dialog layout with a long message, not checked yet)

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Decisions recorded; branch created | — |
| 2026-12-08 | Implemented: migration 0008 `share_message`, renderer + 4 templates, message editor, copy message, share sheet | 3080f99, f8aa0cb |
| 2026-12-08 | Code review approved; UI audit fixes (focus, template overwrite confirm, phone layout, placeholder caret, reset confirm, share wording, clearer failures, template copy); mutation checks 10/10 killed; shuffled stress 5/5 | ee2a51c, 97e02da |
| 2026-12-08 | Yato UAT passed except step 10 (phone layout of the message dialog with a long message: still to check); strict gate green; merged to `main` (no ADR) | merge commit |
