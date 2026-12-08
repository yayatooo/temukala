# 09a · M8a — Custom share message & more share targets

- **Status:** 🔵 In progress · branch `feat/m8a-share-message`
- **Lane:** A · **Depends on:** M8 · Requested by Yato after M8 UAT (2026-12-08)

## Expected output
- On `/dashboard/guests`, "Atur pesan" opens the message editor: pick a built-in template (Formal, Santai, Islami, Kristiani), edit it freely, insert placeholders `{nama_tamu}`, `{tautan}`, `{mempelai}`, see a preview for one guest, save, or go back to the default.
- One message per invitation, used for every guest. Without `{tautan}` the link is still added at the end, so a guest never gets a message without their link.
- Per guest: WhatsApp (as in M8, now with the saved message), plus "Salin pesan" and "Bagikan ke Instagram & lainnya" (the phone's share sheet; copies the message where the browser has none).

## Decisions (Yato, 2026-12-08)
1. Customizable message with built-in templates, done in M8a before M9.
2. Instagram: there is no link that opens an Instagram DM with prefilled text, so share through the phone's share sheet (Web Share API) plus "Salin pesan" as the fallback (e.g. desktop).

## Tasks
- [ ] Column `invitation.share_message` (migration 0008; null = default template); save/reset for the customer's own invitation
- [ ] Message rendering (placeholders, link always present) shared by preview and sharing
- [ ] UI: message editor dialog with templates, placeholders and preview; per-guest copy message + share sheet
- [ ] Tests: rendering rules, length limit, isolation (a customer only changes their own message)
- [ ] Milestone: Yato UAT on phone (Instagram via share sheet) + desktop

## Done when
Gate green on HEAD (verify.sh) · reviewed by a non-author agent · Yato UAT on phone + desktop · merged to `main`.

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Decisions recorded; branch created | — |
