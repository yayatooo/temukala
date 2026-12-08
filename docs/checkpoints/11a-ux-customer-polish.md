# 11a · UX polish (admin + customer)

- **Status:** 🔵 In progress · branch `feat/ux-customer-polish`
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
- [ ] Admin create-customer dialog
- [ ] Login password visibility toggle
- [ ] Editor side column (sticky) with countdown / RSVP / music; compact settings panels
- [ ] Dashboard: latest-guests table, summary without "Belum menjawab"
- [ ] Milestone: Yato UAT on phone + desktop

## Log
| Date | Note | Commit |
|---|---|---|
| 2026-12-08 | Scope and decisions recorded; branch created | — |
