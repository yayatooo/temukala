# Temukala — Phase & Module Plan (Free Pilot)

- **Status:** Proposed, untuk direview Yato
- **Date:** 2026-12-05
- **Related:** PRD v0.2 §14, ADR 0001–0010, 01-folder-architecture.md, 02-setup-prompt.md, BRAND_GUIDELINES.md, tokens.json / temukala.tokens.css

## 1. Cara kerja: vertical module

Satu module = satu irisan vertikal yang **selesai penuh** sebelum module berikutnya di lane yang sama dimulai: table + migration → Zod schema → service → server fn → UI → test → review → merge.

### Definition of Done per module
1. Backend: `*.table.ts` + migration (jika ada), `*.schema.ts`, `*.service.ts`, `*.fn.ts`.
2. Frontend: route + komponen, memakai komponen shared yang sudah ada (lihat §4).
3. Test: business rules di service + **tenant isolation test** untuk setiap server fn yang menyentuh data customer.
4. Gate hijau: `bun run lint`, `typecheck`, `test`, `build` (+ `db:migrate:local` jika ada migration), dengan bukti terikat HEAD SHA.
5. Review oleh agent yang **bukan** penulisnya (default: Codex).
6. Manual UAT checklist module dijalankan Yato di HP + desktop, buktinya ditulis di PR.
7. `features/<x>/README.md` diperbarui. ADR ditulis jika ada trade-off baru.
8. Merge ke `main`. Baru setelah itu module berikutnya di lane yang sama dimulai.

### Kenapa ini mayoritas serial (catatan jujur)
Vertical module berarti setiap module memiliki tabelnya sendiri. Karena migration Drizzle harus serial (hotspot §5 di folder architecture), **lane yang mengubah schema otomatis serial**. Ini **menggantikan** saran saya sebelumnya untuk "buat schema semua tabel sekaligus di Phase 00". Dengan syarat "isolated module" darimu, schema per module lebih konsisten.

Jadi paralelisme nyata hanya ada di:
- **Implementer ≠ reviewer** di module yang sama (Claude menulis, Codex mereview/verifikasi).
- **Lane B** (tanpa schema): content contract, tema, landing. Ini bisa jalan bersamaan dengan Lane A.

Untuk pilot solo, ini justru sehat: konflik minimal dan review tetap independen. Jangan memaksakan 3 agent menulis kode di module berbeda secara bersamaan.

## 2. Dependency graph

```
P0 Foundation (setup prompt)
 └─ P1 Design system (tokens, fonts, shell, shared UI)
     │
     ├─ Lane A (schema, serial) ─────────────────────────────────────────────
     │   M1 Auth & Access ─► M2 Audit ─► M4 Invitations core ─► M5 Admin onboarding
     │        ─► M6 Media ─► M7 Customer editor & publish ─► M8 Guests & share
     │        ─► M9 RSVP ─► M10 Wishes
     │
     └─ Lane B (no schema, parallel) ───────────────────────────────────────
         M3 Content contract + Theme #1 (fixture-driven)  ──► dibutuhkan M4
         M11 Theme #2                                      (setelah M4)

 M12 Landing + public theme catalog (setelah M10; prioritas terakhir)
 P13 Hardening & Launch (setelah semua module)
```

## 3. Phases & modules

### P0 — Foundation ✅ (via 02-setup-prompt.md)
Scaffold, tooling, Bun, folder skeleton, AGENTS.md, skills, `/api/health`. Tambahan: patch AGENTS.md dari §5 dokumen ini.

### P1 — Design system (brand) ✅
- `temukala.tokens.css` → `src/styles/temukala.tokens.css`, di-import di `styles.css`. Light mode saja (dark mode **tidak disetujui** di brand guideline).
- Font: Plus Jakarta Sans (`font-sans`, UI) + Outfit (`font-display`, heading marketing). **Self-host** (perlu persetujuan dependency, mis. `@fontsource-variable/*`, atau file woff2 manual di `public/fonts`) agar tidak ada request ke Google Fonts dan LCP aman.
- Aset brand → `public/brand/`, `public/favicon.*`. **Status aset (2026-12-05):** sudah ada `temukala-horizontal-brand.svg`. **Belum ada:** `temukala-symbol-brand.svg`, `temukala-horizontal-white.svg`, favicon (svg/ico/16/32), `apple-touch-icon.png`, `og-brand.png` (daftar dari BRAND_GUIDELINES §08). P1 bisa dimulai dengan logo horizontal; sisanya wajib ada sebelum P13.
- Shared layout + komponen dasar (lihat §4): `AppShell` (admin & dashboard, sidebar + mobile nav), `PageHeader`, `EmptyState`, `StatCard`, `ConfirmDialog`, `FormField` (TanStack Form + label + error), `DataTable` sederhana (tanpa library tabel dulu).
- Aturan dari guideline: touch target ≥ 44px, focus ring slate terlihat, tanpa supergraphic di layar data-heavy.
- Test: tidak ada test UI copy. Verifikasi = UI audit skill + manual check.

### M1 — Auth & Access (Lane A)
- **Keputusan sebelum mulai:** library auth (Better Auth vs alternatif) lewat spike kecil di Workers + D1 → ADR.
- Tabel: users (role admin/customer, status), sessions, auth tokens (invite/reset, hashed, single-use, `expires_at`).
- Server: `requireAdmin`, `requireCustomer`, `requireOwnership` di `src/server/auth-guard.ts`. Script seed admin pertama.
- UI: `/login`, `/invite/$token` (set password), logout. Guard di layout `admin/` dan `dashboard/`.
- Test: token single-use + expiry, role guard, password tidak pernah di-log.

### M2 — Audit (Lane A, kecil)
- Tabel `audit_logs` (actor, action, target, metadata JSON, timestamp). `recordAudit()` dipanggil dari service lain, bukan dari UI.
- Retro-fit: generate invite/reset link (M1) tercatat.
- UI: belum ada (dilihat di M5).

### M3 — Content contract + Theme #1 (Lane B, paralel dengan M1–M2)
- `features/content/content.schema.ts`: Zod content contract v1 dengan `schemaVersion`. Berisi semua section PRD §8, setiap section opsional memiliki `enabled` (ADR 0004, 0009), Gift (maks 3 rekening), Music (ref media).
- `src/themes/types.ts`: `ThemeProps` (published content + guest context opsional).
- Theme #1 di `src/themes/<id>/`, dirender dari **fixture JSON** (belum ada DB). Token tema di-scope di container tema, **tidak menimpa `:root`** (aturan brand).
- Komponen lintas tema: `Countdown`, `MusicPlayer` (tanpa autoplay, mulai setelah "Buka Undangan"), `GiftCard` (copy), `Gallery` (lazy, ukuran eksplisit).
- Test: content schema (field wajib, batas Gift, section disabled tetap tersimpan).

### M4 — Invitations core (Lane A; butuh M1, M2, M3)
- Tabel `invitations` (owner_id, slug, status, draft/published content + theme, `activated_at`, `expires_at`, `activation_source`, `suspended_at`, `published_at`).
- Service: slug policy (ADR 0005), **satu fungsi eligibility** (ADR 0002), publish (validasi + single UPDATE), unpublish.
- Public route `/$weddingSlug`: render `published_content` lewat theme registry. Halaman status untuk expired/suspended/not found tanpa membocorkan konten. OG metadata per undangan, **tanpa nama tamu** (aturan brand §08).
- Test: matriks eligibility, publish menolak draft yang tidak valid, draft tidak bocor ke publik (AC-04, AC-05, AC-10).

### M5 — Admin onboarding (Lane A)
- Admin: buat customer + invitation sekaligus + invite link (ADR 0001, 0003), list/search customer & wedding, suspend/activate, ubah `expires_at`, generate reset link, lihat audit log, dashboard counts (ADM-01..03, 07). Theme list read-only (ADR 0008).
- Test: batas 1 invitation per customer, semua aksi admin tercatat di audit, customer tidak bisa memanggil fn admin.
- **Milestone:** setelah M5, kamu sudah bisa onboarding customer sungguhan (AC-01).

### M6 — Media (Lane A)
- Tabel `media` (invitation_id, key, kind image/audio, size, mime). Upload gambar (resize di client → WebP) dan MP3 ≤ 10 MB (ADR 0009, 0010). Route `/media/*` immutable cache. Delete dengan cek referensi di draft + published.
- Test: tolak MIME/ukuran/kuota berlebih (magic bytes), isolasi antar customer, delete ditolak jika masih direferensikan.

### M7 — Customer editor & publish (Lane A)
- Dashboard customer (status, masa aktif, countdown), structured editor per section + toggle, pilih/ganti tema dengan badge "tidak tampil di tema ini", preview draft, publish/unpublish, edit slug sebelum first publish.
- Autosave draft: debounced mutation (TanStack Query), **bukan** optimistic.
- Test: ownership di setiap fn editor, ganti tema tidak menghapus konten (AC-03).
- **Milestone:** customer bisa publish undangan sendiri.

### M8 — Guests & share (Lane A)
- Tabel `guests` (invitation_id, name, group, `public_id`, archived_at). CRUD, cari, grup, arsip, regenerate `public_id` (ADR 0006). Copy link + tombol WhatsApp dengan pesan personal.
- Public route `/$weddingSlug/$guestKey`: lookup hanya via `public_id`.
- Test: `public_id` unik per invitation, nama boleh kembar, guest dari invitation lain tidak ter-resolve (AC-06).

### M9 — RSVP (Lane A)
- **Keputusan sebelum mulai:** mekanisme rate limit (Workers Rate Limiting binding vs counter di D1) → ADR.
- Tabel `rsvps` (guest_id unik → upsert). Form hanya di link personal (ADR 0007). Monitoring: pending/hadir/tidak hadir + jumlah orang, terpisah dari jumlah tamu terdaftar.
- Test: upsert idempotent / retry tidak duplikat (AC-07, AC-09), link umum tidak bisa RSVP.

### M10 — Wishes (Lane A)
- Tabel `wishes` (invitation_id, guest_id nullable, name, message, hidden_at). Form di link umum + personal, honeypot, rate limit, panjang maks. Tampil ke semua tamu; customer bisa hide.
- Test: hidden wish tidak tampil publik, validasi + honeypot.
- **Milestone:** journey end-to-end lengkap.

### M11 — Theme #2 (Lane B, setelah M4)
- Theme #2 memakai content contract yang sama. Pilihan tema di dashboard customer (M7) membaca registry, jadi tidak bergantung pada landing.

### M12 — Landing + public theme catalog (terakhir, setelah M10)
- Prioritas paling akhir sesuai keputusan Yato (2026-12-05): fokus utama adalah Admin Platform, Customer Platform, dan public invitation page (yang tetap core karena tamu butuh halaman ini untuk RSVP).
- Sampai M12 selesai, `/` cukup redirect ke `/login` (pilot di-onboard oleh admin, jadi tidak perlu halaman marketing).
- Isi: landing `/`, katalog `/themes` dengan preview dari fixture, metadata + OG brand (`og-brand.png`), `font-display` (Outfit) untuk heading marketing.

### P13 — Hardening & Launch
- **Keputusan sebelum mulai:** D11 (retensi) dan D12 (caching). Keduanya masih open.
- Security pass (code-review skill, fokus tenant isolation di semua fn), backup/restore D1 (diverifikasi, bukan hanya ditulis), error monitoring, LCP di Android menengah, accessibility WCAG 2.2 AA pada core flows, WhatsApp preview di perangkat nyata, runbook deploy + rollback, custom domain `temukala.craftbygrace.com`.
- Manual UAT seluruh AC-01..AC-12. Lalu pilot launch.

## 4. Reusable components: aturan, bukan tebakan

Syaratmu "jangan buat card berulang" benar. Tapi kebalikannya juga mahal: komponen generik yang dibuat terlalu dini akhirnya penuh prop dan `variant` untuk semua kasus. Aturannya:

| Level | Lokasi | Kapan |
|---|---|---|
| Primitive | `src/shared/ui/` (shadcn: Button, Card, Input, Dialog…) | Selalu dipakai; tidak boleh membuat versi sendiri. |
| Composite platform | `src/shared/components/` (AppShell, PageHeader, StatCard, EmptyState, FormField, ConfirmDialog, DataTable) | Pola yang dipakai ≥ 2 fitur. Dibuat di P1 untuk yang sudah pasti dipakai. |
| Domain component | `src/features/<x>/components/` | Hanya dipakai satu fitur. Dipindah ke shared saat fitur kedua membutuhkannya (rule of two), bukan sebelumnya. |
| Theme component | `src/themes/shared/` atau `src/themes/<id>/` | Komponen undangan publik; tidak mencampur dengan UI dashboard. |

Sebelum membuat komponen/fungsi baru, agent **wajib mencari** yang sudah ada di `shared/` dan fitur terkait.

## 5. Rules tambahan untuk AGENTS.md

Hasil cek terhadap setup prompt (02):

| Rule Yato | Sudah ada? | Tindakan |
|---|---|---|
| Isolated vertical module | Sebagian (feature folders), tapi DoD per module belum ada | Tambah |
| Kode tidak "magic", mudah dibaca | Sebagian ("smallest correct change", KISS) | Tambah eksplisit |
| Hindari `any` | Tidak (hanya "TypeScript strict") | Tambah + enforce Biome |
| `useEffect` = plan Z | Tidak | Tambah |
| Jangan duplikasi service/komponen | Tidak eksplisit | Tambah (§4) |

Snippet untuk ditambahkan ke `AGENTS.md` (beri ke agent dengan prompt: *"Append this section to AGENTS.md, enforce the Biome rules it mentions, run lint/typecheck, commit."*):

```markdown
## Code rules

### Module workflow
- Work one vertical module at a time: table + migration → Zod schema → service → server fn → UI → tests → review → merge. Do not start the next module in the same lane before the current one is merged.
- Module Definition of Done: see docs/phase-plan.md §1.

### Readability over cleverness
- Code must be readable by a mid-level developer without explanation. Prefer explicit, boring code over clever abstractions.
- No metaprogramming, no generic "factory" helpers, no deep generic types unless an existing ADR justifies them.
- Name things after the business concept (e.g. `publishInvitation`, not `processEntity`).
- One function = one job. If you need a comment to explain *what* code does, rewrite it; comments explain *why*.

### Types
- No `any` (Biome `noExplicitAny` = error). Use `unknown` + Zod parsing at boundaries.
- No `as` casts to silence errors, no `@ts-ignore`/`@ts-expect-error` without a linked reason.
- Infer types from Zod schemas and Drizzle tables (`z.infer`, `$inferSelect`) instead of redeclaring them.

### React data & effects
- Server state lives in TanStack Query (or route loaders). Never fetch inside `useEffect`.
- Forms use TanStack Form. Derived values are computed during render, not synced with `useEffect` + `useState`.
- `useEffect` is the last resort, allowed only to sync with something outside React (audio element, IntersectionObserver, timers for countdown, browser APIs). Every `useEffect` needs a one-line comment saying which external system it syncs with.

### No duplication
- Before writing a new component, hook, util, or service function, search `src/shared/` and the related feature. Reuse or extend it.
- UI primitives come from `src/shared/ui` (shadcn). Never re-implement Button/Card/Input/Dialog.
- Shared composites live in `src/shared/components`. A feature component moves there when a second feature needs it (rule of two), not earlier.
- One business rule = one function in one service. Other features call it; they never reimplement it.
```

Catatan enforce:
- `noExplicitAny` bisa ditegakkan Biome secara otomatis.
- Larangan `useEffect` untuk fetch **tidak** bisa ditegakkan otomatis dengan andal oleh Biome. Penegakannya lewat code-review skill (Codex) dan komentar wajib di setiap `useEffect`. Sebaiknya tambahkan juga ke checklist code-review skill.

## 6. Keputusan yang masih terbuka, sesuai urutan dibutuhkan

| Kapan | Keputusan |
|---|---|
| ~~Sebelum P1~~ | ✅ Diputuskan 2026-12-05 (Yato): self-host font via `@fontsource-variable/outfit` + `@fontsource-variable/plus-jakarta-sans`, konsisten dengan pola fontsource yang sudah ada. |
| Sebelum P13 | Aset brand yang belum ada: symbol, logo putih, favicon set, apple-touch-icon, og-brand.png |
| Sebelum M1 | Library auth (spike + ADR) |
| Sebelum M9 | Mekanisme rate limit (ADR) |
| Sebelum P13 | D11 retensi, D12 caching |
| Kapan saja | 3 item [PROVISIONAL] di setup prompt |
