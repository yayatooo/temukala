# M5a — Onboarding customer yang bisa di-retry (idempotent)

- **Status:** ✅ Done (Yato UAT passed 2026-12-07)
- **Lane:** A (serial, sebelum M6)
- **Depends on:** M5 merged (`main` = `fe168d1` atau setelahnya)
- **Blocks:** M6 Media
- **Related:** ADR 0001 (invite link), ADR 0003 (1 invitation per customer), migration 0004 (unique index `invitation.owner_id`)

---

## 1. Masalah

`createCustomerWithInvitation` punya dua write yang **tidak bisa** digabung dalam satu `db.batch`:

```
pre-check ──► (A) Better Auth createUser ──► (B) insert invitation draf ──► (C) audit ──► (D) link aktivasi 72 jam
                                               │ gagal
                                               └─► compensation: hapus user dari (A)
```

Kalau compensation **juga gagal**, atau Worker mati di antara (A) dan (B) (timeout, deploy, isolate di-evict), hasilnya adalah **orphan customer**: akun ada, undangan tidak ada. Retry oleh admin lalu ditolak di pre-check dengan "email sudah terdaftar", dan admin tidak punya jalan keluar dari UI.

**Kenapa ini nyata, bukan teoretis:** compensation adalah write kedua ke database yang sama yang baru saja gagal. Kalau penyebab gagalnya D1 sedang bermasalah, kemungkinan besar compensation-nya ikut gagal. Compensation memperkecil jendela kegagalan, tapi tidak pernah menutupnya.

## 2. Keputusan (pilihan Yato: opsi 2)

Onboarding menjadi **idempotent terhadap orphan**: kalau email sudah dimiliki customer yang "belum selesai di-onboard", menjalankan onboarding lagi **melanjutkan** dari state itu (buat undangan, audit, link) alih-alih error.

### Definisi orphan (dihitung, tidak disimpan)

Satu user dianggap **resumable** jika **semua** kondisi ini benar:

| # | Kondisi | Kenapa |
|---|---|---|
| 1 | `role = 'customer'` | Admin tidak boleh "di-onboard ulang" jadi customer. |
| 2 | Tidak di-ban (`banned` false/null) | Ban adalah keputusan sadar admin. Retry onboarding tidak boleh jadi jalan pintas untuk un-ban. |
| 3 | Belum punya password (tidak ada row `account` credential dengan password) | Kalau sudah punya password, berarti sudah aktivasi = customer sungguhan. |
| 4 | Tidak punya invitation (`owner_id = user.id` tidak ada) | Inilah "bagian yang kurang". |

**Kenapa dihitung, bukan kolom `onboarding_status`?** Sama dengan prinsip eligibility di M4: status turunan yang disimpan bisa tidak sinkron dengan fakta. Kolom status juga harus di-update di langkah yang sama yang bisa gagal, jadi justru ikut rusak di skenario yang mau kita tangani. Fakta "punya invitation atau tidak" selalu benar.

### Hasil klasifikasi email

Ganti pre-check "email belum terdaftar" menjadi satu fungsi klasifikasi:

```ts
type OnboardingTarget =
  | { kind: 'new' }                          // email belum ada → alur normal
  | { kind: 'resume'; userId: string }       // orphan → lanjutkan
  | { kind: 'taken'; reason: 'onboarded' | 'admin' | 'banned' | 'activated' }
```

`taken` tetap error, dengan pesan yang lebih jelas untuk admin (ini halaman admin, jadi tidak ada masalah enumeration seperti di halaman publik):

| reason | Pesan (contoh) |
|---|---|
| `onboarded` | "Customer dengan email ini sudah punya undangan. Buka detail customer untuk membuat link baru." |
| `admin` | "Email ini dipakai akun admin." |
| `banned` | "Customer ini sedang ditangguhkan. Aktifkan dulu dari detail customer." |
| `activated` | "Customer ini sudah aktivasi akun." (kasus aneh: punya password tapi tanpa undangan, perlu dicek manual) |

### Alur baru

```
classify(email)
 ├─ taken  → error (tanpa write apa pun)
 ├─ new    → createUser ─► batch[insert invitation, audit] ─► link
 │            └─ batch gagal → compensation (best-effort) → error asli
 └─ resume → batch[update nama user, insert invitation, audit(resumed)] ─► link
              └─ batch gagal → error (TANPA compensation)
```

Poin penting:

1. **Audit dipindah ke batch yang sama dengan insert invitation** (kalau saat ini belum). Dengan begitu invitation dan audit selalu atomik. Satu-satunya langkah setelah batch adalah membuat link aktivasi, dan kegagalan di situ sudah punya jalan keluar: tombol "Generate link" yang sudah ada di detail customer.
2. **Compensation hanya boleh jalan kalau user dibuat oleh request ini** (`createdInThisRequest`). Di jalur `resume`, user milik request lain (atau attempt sebelumnya). Menghapusnya bisa ikut menghapus undangan yang baru saja dibuat request pemenang race (cek apakah FK `invitation.owner_id` punya `ON DELETE CASCADE`; kalau iya, risikonya jadi kehilangan data).
3. **Compensation tetap best-effort**: kalau gagal, `console.error` dengan konteks (userId, email ter-masking), lalu lempar **error asli**, bukan error compensation. Orphan yang tersisa sekarang bisa diselesaikan lewat retry, jadi kegagalan compensation tidak lagi fatal.
4. **Nama di jalur resume:** input form terbaru yang menang (update `user.name` di batch yang sama). Orphan belum pernah dipakai siapa pun, jadi tidak ada data yang hilang. Tema, slug, dan tanggal akses juga diambil dari input terbaru, karena attempt sebelumnya tidak pernah menyimpan invitation.

### Race: double submit / dua admin tab

Kita **tidak** menambah lock. Yang menjaga kebenaran adalah constraint database yang sudah ada:

| Skenario | Yang terjadi | Penjaga |
|---|---|---|
| Dua request `resume` untuk orphan yang sama | Keduanya lolos classify, keduanya insert invitation. Satu menang, satu kena UNIQUE `invitation.owner_id`. | Unique index migration 0004 |
| Dua request `new` dengan email sama | Keduanya lolos classify, keduanya `createUser`. Satu kena UNIQUE `user.email` dari Better Auth. | Unique email Better Auth |
| Dua customer berbeda rebutan slug | Satu kena UNIQUE `invitation.slug`. | Unique slug (M4) |

**Kenapa constraint, bukan cek-lalu-tulis di aplikasi?** Pola "SELECT dulu, lalu INSERT kalau belum ada" selalu punya celah di antara SELECT dan INSERT (TOCTOU, time-of-check to time-of-use). D1 tidak punya interactive transaction / `SELECT ... FOR UPDATE`, jadi celah itu tidak bisa ditutup dari aplikasi. Constraint UNIQUE dicek atomik oleh SQLite, jadi itu satu-satunya penjaga yang benar-benar tahan race. Pre-check tetap ada, tapi fungsinya untuk **pesan error yang ramah**, bukan untuk kebenaran.

Pihak yang kalah race wajib:
- **tidak** menjalankan compensation (lihat poin 2 di atas),
- memetakan error UNIQUE ke pesan yang jelas, bukan 500. Ingat pelajaran M4: Drizzle membungkus error D1, pesan aslinya ada di `error.cause`. Buat satu helper kecil, mis. `getUniqueViolation(error): 'invitation_owner' | 'invitation_slug' | 'user_email' | null`.

| Violation | Pesan |
|---|---|
| `invitation_owner` | "Onboarding customer ini baru saja diproses. Muat ulang halaman." |
| `user_email` | sama dengan di atas |
| `invitation_slug` | "Slug sudah dipakai. Pilih slug lain." |

## 3. Scope

### In scope
- Fungsi klasifikasi email (`classifyOnboardingTarget`) di service onboarding. Pakai ulang query "sudah punya password" yang sudah ada (versi `leftJoin`, **bukan** correlated subquery, lihat bug M5 #1).
- Jalur `resume` di `createCustomerWithInvitation`.
- Audit dipindah ke batch invitation (jika belum), metadata `{ resumed: boolean }`.
- Compensation hanya untuk user yang dibuat request ini, best-effort, error asli yang dilempar.
- Pemetaan UNIQUE violation → pesan error.
- Return value fn menyertakan `resumed: boolean`; UI menampilkan toast berbeda: "Onboarding yang tertunda berhasil dilanjutkan."
- Test (lihat §5).
- ADR baru (nomor berikutnya setelah 0012): "Onboarding resumes orphan customers instead of relying on compensation alone".
- Update `features/<admin|onboarding>/README.md`.

### Out of scope (sengaja)
- Badge "onboarding belum selesai" di daftar customer. Catat sebagai follow-up kalau UAT menunjukkan perlu.
- Cleanup job untuk orphan yang ditinggalkan (YAGNI di pilot; orphan tidak bisa login karena tidak punya password maupun link).
- Idempotency key per request (`clientId`). Email sudah berfungsi sebagai natural idempotency key di kasus ini.
- Menangani state "invitation ada, link belum dibuat". Itu sudah bisa diselesaikan dengan "Generate link" yang ada.
- Migration baru. Seharusnya **tidak perlu** (unique `owner_id` sudah ada di 0004). Kalau ternyata perlu, berhenti dan diskusikan dulu.

## 4. Tasks

Urutan mengikuti workflow modul. Tidak ada table/migration baru.

- [x] **0. Verifikasi asumsi di kode** (task ini ditulis dari ringkasan M5, bukan dari kode langsung). Cek dan catat di Log:
  - urutan batch saat ini: apakah audit sudah satu batch dengan insert invitation?
  - FK `invitation.owner_id`: `ON DELETE CASCADE` atau tidak?
  - normalisasi email: Better Auth menyimpan lowercase? Klasifikasi wajib pakai normalisasi yang sama (`trim().toLowerCase()`), kalau tidak `Anin@x.com` lolos sebagai `new` lalu gagal di `createUser`.
  - nama constraint/index UNIQUE yang muncul di `error.cause` untuk owner_id, slug, email.
- [x] **1. Schema** (fn tidak punya output schema; tipe return di-infer dan kini menyertakan `resumed`) (`*.schema.ts`): tambah `resumed: boolean` di output schema fn onboarding. Input tidak berubah.
- [x] **2. Service:**
  - `classifyOnboardingTarget(db, email)` → `OnboardingTarget`.
  - `getUniqueViolation(error)` helper.
  - Refactor `createCustomerWithInvitation`: cabang `new` / `resume` / `taken`, flag `createdInThisRequest`, compensation best-effort.
- [x] **3. Server fn:** tidak ada perubahan logika selain meneruskan `resumed`. `requireAdmin` tetap baris pertama (test glob M5 akan menjaga ini).
- [x] **4. UI:** toast resume; pesan error `taken` dan race tampil di form (bukan toast generik).
- [x] **5. Test** (§5).
- [x] **6. ADR + README.**
- [x] **7. Review agents** (code-review, test-rules: mutation + stress `--sequence.shuffle`), `verify.sh`, UAT Yato, merge.

## 5. Test cases

Semua di level service, Vitest runtime Workers, D1 nyata. Pakai email/slug unik per test (pelajaran bug M5 #2).

**Cara mensimulasikan "compensation gagal / Worker mati":** tidak perlu mock. Buat state hasil kegagalan itu langsung: create user customer lewat Better Auth (sama seperti langkah A), tanpa invitation. Itu persis state yang tertinggal di production.

| ID | Skenario | Expected |
|---|---|---|
| T1 | Onboarding baru, normal | Sukses, `resumed: false`, 1 user, 1 invitation, 1 audit `resumed: false`, link dibuat. (regresi) |
| T2 | **Orphan → retry** | Seed orphan, panggil onboarding dengan email sama → sukses, `resumed: true`, `userId` **sama** dengan orphan (bukan user baru), 1 invitation, audit `resumed: true`. |
| T3 | Orphan → retry dengan nama/tema/slug berbeda | Nilai yang tersimpan = input terbaru. |
| T4 | Email beda kapitalisasi (`ANIN@x.com` vs orphan `anin@x.com`) | Terklasifikasi `resume`, bukan `new`. |
| T5 | Customer lengkap (punya invitation) | Error `onboarded`, tidak ada write (jumlah invitation & audit tidak berubah). |
| T6 | Email milik admin | Error `admin`, tidak ada write. |
| T7 | Orphan yang di-ban | Error `banned`, user tetap banned, tidak ada invitation. |
| T8 | Customer punya password tapi tanpa invitation | Error `activated`, tidak ada write. |
| T9 | **Compensation gagal** | Jalur `new`, paksa insert invitation gagal (mis. slug sudah dipakai invitation lain) dan `vi.spyOn` fungsi hapus user agar throw → error yang dilempar adalah error slug (bukan error compensation), user tertinggal sebagai orphan, lalu retry dengan slug lain → sukses `resumed: true`. Ini test end-to-end untuk alasan task ini ada. |
| T10 | Compensation normal masih jalan | Jalur `new`, insert invitation gagal → user dihapus, tidak ada orphan. (regresi) |
| T11 | **Double submit pada orphan** | `Promise.all` dua panggilan identik. Assert **invariant**, bukan urutan: tepat 1 sukses, yang lain error `invitation_owner` (pesan ramah, bukan 500); tepat 1 invitation; user orphan **masih ada**; tepat 1 audit onboarding. |
| T12 | Double submit email baru | `Promise.all` dua panggilan → tepat 1 user, tepat 1 invitation, loser dapat pesan ramah, tidak ada compensation yang menghapus user pemenang. |
| T13 | Jalur resume tidak pernah menghapus user | `vi.spyOn` fungsi hapus user, paksa batch resume gagal (slug bentrok) → fungsi hapus **tidak dipanggil**, orphan masih ada. |
| T14 | Guard | Customer memanggil fn onboarding → ditolak. (sudah ada dari M5, pastikan tetap hijau) |

**Catatan T11/T12:** di Workers, `Promise.all` belum tentu benar-benar berselang-seling di titik yang kita mau. Karena itu assert invariant yang harus benar **apa pun** urutannya. Jalankan stress run (mis. 20x + shuffle) untuk memastikan tidak flaky. T13 adalah versi deterministik dari "loser tidak boleh compensate".

## 6. Done when

- [x] Semua T1–T14 hijau, stress run shuffle tanpa flaky.
- [x] Mutation check: menghapus cek `createdInThisRequest` atau salah satu kondisi orphan (role/banned/password/invitation) membuat minimal satu test gagal.
- [x] Tidak ada migration baru (atau, jika ternyata perlu, sudah didiskusikan dan ada ADR).
- [x] `verify.sh` hijau (lint, typecheck, test, build, migrate) dengan bukti terikat HEAD SHA.
- [x] Review agent (bukan penulis) tanpa temuan blocking.
- [x] ADR baru + README feature diperbarui.
- [x] **UAT Yato** (desktop + HP):
  1. Onboarding normal masih berjalan, link tampil sekali.
  2. Buat orphan di local (create user customer tanpa invitation lewat script/seed), lalu onboarding dengan email itu → toast "dilanjutkan", customer muncul lengkap di daftar.
  3. Klik submit dua kali cepat → hanya satu customer/undangan, tidak ada error 500.
  4. Onboarding dengan email customer yang sudah lengkap → pesan "sudah punya undangan".
  5. Onboarding dengan email customer yang di-suspend → pesan "ditangguhkan".
  6. Audit log menunjukkan satu entri onboarding dengan penanda resumed.

## 7. Catatan belajar (why)

- **Compensation vs idempotency.** Compensation mencoba *mencegah* state setengah jadi. Idempotency menerima bahwa state setengah jadi *pasti* kadang terjadi, lalu membuat retry aman. Di sistem tanpa transaksi lintas sistem (Better Auth + D1 batch), idempotency lebih kuat karena tidak bergantung pada langkah pembersihan yang bisa ikut gagal. Pola yang sama dipakai di payment (idempotency key Stripe) dan message queue (at-least-once delivery + consumer idempotent).
- **Natural key sebagai idempotency key.** Email unik per user, jadi email sendiri sudah menjadi kunci "request ini sama dengan yang tadi". Tidak perlu tabel idempotency key terpisah.
- **Kenapa compensation tidak dihapus sekalian?** Masih berguna untuk kasus umum (request gagal, compensation sukses) supaya tidak ada akun yatim yang menumpuk. Bedanya, sekarang gagalnya compensation bukan lagi jalan buntu.
- **Batas yang tetap ada:** kalau `createUser` sukses tetapi responsnya hilang (Worker mati setelah Better Auth commit), request itu tidak tahu user sudah dibuat. Itu tetap aman: retry akan mengklasifikasikannya sebagai `resume`. Inilah inti kenapa klasifikasi berbasis fakta di DB lebih tahan daripada flag di memori.

## Log

- 2026-12-07 — Task dibuat dari diskusi M5 (risiko compensation gagal). Yato memilih opsi idempotent. Ditulis dari ringkasan M5 (`main` = `fe168d1`), belum dari kode langsung: lihat task 0.
- 2026-12-07 — **Task 0 (hasil verifikasi kode):**
  - Audit: `invitation.created` sudah satu batch dengan insert, tetapi `customer.created` ditulis **terpisah setelah batch** → dipindah ke batch (lewat opsi `alongside` di `createInvitation`).
  - FK `invitation.owner_id`: **`ON DELETE RESTRICT`**, bukan cascade. Jaring pengaman tambahan: compensation tidak bisa menghapus akun yang sudah punya undangan pemenang race.
  - Email: schema form `trim().toLowerCase()`, Better Auth juga menyimpan lowercase → klasifikasi memakai email yang sudah dinormalisasi schema.
  - Pesan UNIQUE dari SQLite memakai nama kolom: `invitation.owner_id`, `invitation.slug`, `user.email` (bisa terbungkus di `cause`) → helper `getUniqueViolation` di `src/server/db-errors.ts`.
- 2026-12-07 — **Implementasi** (deviasi kecil dari rencana):
  - T9 "compensation gagal" disimulasikan dengan trigger SQLite sementara yang menolak `DELETE` pada `user`, bukan `vi.spyOn`. Spy tidak bisa mencegat pemanggilan di dalam modul yang sama, dan trigger meniru D1 bermasalah secara nyata. T13 juga tanpa spy: dibuktikan dari akun yatim yang tetap ada.
  - Double submit dengan slug sama bisa kena UNIQUE `slug` sebelum `owner_id`. Kalau slug itu ternyata milik customer yang sama, pesannya "baru saja diproses", bukan "slug dipakai".
  - Urutan alasan `taken`: admin → sudah punya undangan → ditangguhkan → sudah punya password.
  - Kode error `email_taken` diganti `email_onboarded` / `email_admin` / `email_banned` / `email_activated` / `onboarding_in_progress`.
  - Dev seed menambah `onboarding-tertunda@temukala.test` untuk UAT langkah 2. Audit log menampilkan "Onboarding tertunda dilanjutkan".
  - Bukti: 100 test hijau; mutation check 6/6 mati (cek `resumed` sebelum compensation, 4 kondisi orphan, pemetaan slug double submit); stress 20/20 shuffle.
- 2026-12-07 — **Code review** (request changes, 2 wajib) → diperbaiki:
  - Urutan pre-check: email diklasifikasi **sebelum** cek slug, jadi submit ulang setelah submit pertama selesai mendapat "sudah punya undangan", bukan "slug dipakai". Sebelumnya T11/T12 hanya lulus kalau kedua panggilan berjalan bersamaan; sekarang invariant berlaku untuk urutan apa pun, dan ada test deterministik T11b.
  - T15 baru: akun yang sudah punya undangan tidak bisa dihapus (`ON DELETE RESTRICT`), jaring pengaman untuk interleaving "loser menghapus akun yang baru di-resume pemenang". Mutasi ke CASCADE tertangkap.
  - Opsional yang ikut dikerjakan: FK gagal (akun terhapus sebelum batch resume) → "baru saja diproses"; lookup pemilik slug yang gagal tidak menggantikan error asli; helper error DB dites dengan error D1 sungguhan; dev seed mencabut link dan session lama dan menolak email non-customer; dua jendela race kecil dicatat di ADR.
  - Dokumen task ini dipindah dari `docs/decision/0013-…` ke checkpoints (keputusan Yato), supaya nomor ADR 0013 dipakai ADR yang sebenarnya.
  - Bukti: 104 test hijau, mutation 8/8 mati, stress 20/20 shuffle.
- 2026-12-07 — **Re-review** (request changes, 1 medium) → diperbaiki: celah cermin. Request B sudah mengklasifikasi email, lalu A selesai sebelum B mengecek slug, sehingga B dulu mendapat "slug dipakai". Sekarang pre-check slug yang gagal mengklasifikasi ulang email (`email_onboarded` kalau sudah ter-onboard). Interleaving ini dites **deterministik** (`customers.onboarding-window.test.ts`: mock `isSlugTaken` menjalankan request A tepat di titik itu). Pemetaan FK hanya di jalur resume; T15 memastikan error-nya memang FK.
- 2026-12-07 — Re-review approve; gate strict hijau di `163f5d1` (106 test, worktree bersih); **UAT Yato lolos**; merge ke `main`.
