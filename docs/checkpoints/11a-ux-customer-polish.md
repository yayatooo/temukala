# 11a · UX polish (admin + customer)

- **Status:** ✅ Done · merged to `main`
- **Lane:** A · **Depends on:** M10 · Requested by Yato (2026-12-08) before M11
- **Scope:** UI/UX only; no backend logic, schema or server-function changes.

## Expected output
1. **Admin, new customer:** created from a dialog on the customer list (few fields, faster) instead of a separate page; the one-time activation link is shown in the same dialog.
2. **Login:** show/hide password button (eye icon) on the password field.
3. **Editor:** Hitung mundur, Konfirmasi kehadiran (RSVP) and Musik move to the side column, which stays in view while scrolling (desktop).
4. **Editor side panels** (Tema, Alamat undangan, Masa berlaku tautan, Tarik undangan): simpler and more compact; long descriptions removed.
5. **Customer dashboard:** "Belum menjawab" card removed; a table of the latest guests with status and quick share (Salin tautan, WhatsApp) plus "Lihat semua tamu".

## Decisions (Yato, 2026-12-08)
- Dashboard table = latest guests with quick actions.
- The whole Musik section (switch + song picker) moves to the side column.

## Tasks
- [x] Admin create-customer dialog
- [x] Login password visibility toggle
- [x] Editor side column (sticky) with countdown / RSVP / music; compact settings panels
- [x] Dashboard: latest-guests table, summary without "Belum menjawab"
- [x] Milestone: Yato UAT on phone + desktop

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Scope and decisions recorded; branch created | — |
| 2026-12-08 | Implemented the five requests | 076441b, e107e8e, cf9f1d0, d94c06d |
| 2026-12-08 | Code review of the first four commits approved (optional notes applied); UI audit fixes: phone-friendly dashboard table, Back/leave guard on the activation link, side column from xl with on/off sections first, phone order settings → content → extras, theme select, dependent toggles hidden while off, password toggle inside the field | e9ae0b7 |
| 2026-12-08 | Re-review of e9ae0b7 asked for one fix (closing the dialog could prompt twice and lose the link); fixed with phone reading order, theme select and Ucapan card follow-ups; re-review approved | 1eca461 |
| 2026-12-08 | Yato UAT passed; strict gate green; merged to `main` (no ADR) | merge commit |
