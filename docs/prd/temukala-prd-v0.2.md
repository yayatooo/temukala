# Temukala — Product Requirements Document

| Document information | Value |
|---|---|
| Version | 0.2 |
| Status | Draft — Free Pilot baseline; pending remaining product decisions |
| Date | 5 December 2026 |
| Product | Temukala |
| Product type | Self-service digital wedding invitation |
| Target release | Free Pilot — date not yet set |

## 1. Product overview

Temukala adalah platform undangan pernikahan digital yang memungkinkan customer membuat, menyesuaikan, mempublikasikan, dan membagikan undangan secara mandiri. Customer juga dapat mengelola daftar tamu dan memonitor RSVP dalam satu platform.

Temukala memiliki dua management platforms: Admin Platform untuk pengelolaan bisnis dan Customer Platform untuk pengelolaan undangan. Public Invitation adalah halaman yang diakses tamu, bukan platform manajemen ketiga.

**Product positioning:** digital invitation studio dengan pengalaman yang elegan, personal, dan mudah digunakan.

**Release strategy (confirmed):** pilot gratis untuk teman sebagai pengguna awal. Temukala merupakan supplementary project; validasi pengalaman nyata lebih penting daripada kesiapan monetisasi. Tidak ada kewajiban pembayaran, wallet, atau konfigurasi billing aktif pada pilot. Komersialisasi adalah fase berikutnya, tanpa tanggal komitmen.

**Public domain (confirmed):** `temukala.craftbygrace.com`.

## 2. Problem statement

Hipotesis masalah yang ingin diselesaikan (belum divalidasi melalui riset customer):

- Customer sering bergantung pada penyedia jasa untuk melakukan perubahan kecil pada undangan.
- Pengiriman undangan personal dan pencatatan konfirmasi kehadiran dapat membutuhkan pekerjaan manual berulang.
- Pengelolaan undangan per customer secara terpisah menyulitkan operator untuk meningkatkan kapasitas bisnis.
- Website builder yang terlalu fleksibel dapat membuat proses penyusunan undangan terasa rumit.

## 3. Goals and non-goals

### Product goals

- Customer dapat menyelesaikan undangan tanpa bantuan teknis setelah memperoleh akses.
- Satu invitation engine mendukung beberapa tema tanpa mengharuskan input ulang konten yang sama.
- Tamu dapat menerima undangan personal dan mengirim RSVP tanpa membuat akun.
- Admin dapat mengelola customer, undangan, tema, dan aktivasi gratis dari satu tempat; konfigurasi harga disiapkan sebagai batas domain untuk fase komersial.
- Seluruh undangan berjalan dalam satu aplikasi tanpa deployment per customer.

### Non-goals (Free Pilot)

Pembayaran manual/otomatis, wallet, checkout, billing aktif, drag-and-drop website builder bebas, marketplace tema, reseller/white-label, custom domain per customer, native mobile application, pengiriman WhatsApp massal otomatis, dan jenis acara selain pernikahan. Semuanya dapat dievaluasi setelah pilot.

## 4. User roles and access

| Role | Responsibilities | Access boundary |
|---|---|---|
| Admin | Mengelola bisnis, customer, undangan, tema, harga, dan aktivasi | Seluruh data operasional sesuai otorisasi |
| Customer | Mengelola undangan, konten, media, tema, dan tamu | Undangan milik sendiri saja |
| Guest | Membuka undangan dan mengirim RSVP/ucapan | Undangan publik dan interaksi yang diizinkan; tanpa akses dashboard |

Free Pilot menggunakan Admin dan Customer sebagai dua authenticated roles. Guest tidak membutuhkan akun. Server wajib memeriksa role dan ownership pada setiap operasi yang dilindungi; route guard saja tidak cukup.

## 5. Product surfaces and navigation

| Surface | Proposed navigation | Access |
|---|---|---|
| Landing & Catalog | Home, Themes, Login | Public |
| Admin Platform | Dashboard, Customers, Weddings, Themes | Admin |
| Customer Platform | Dashboard, My Invitation, Themes, Guests, RSVP & Wishes, Share | Customer |
| Public Invitation | Cover, Couple, Event, optional sections, RSVP, Closing | Public, jika memenuhi aturan publikasi |

Landing dan Public Invitation merupakan public surfaces; hanya Admin dan Customer yang merupakan management platforms. Nama menu dan rute masih dapat disesuaikan saat UX design. Pricing dan Payments tetap planned modules; tidak harus terlihat sebagai menu aktif selama pilot.

## 6. Core user journey (Free Pilot; onboarding proposed)

1. Pengguna pilot melihat landing page dan tema.
2. Admin membuat akun atau mengaktifkan akses gratis bagi pengguna pilot (proposed onboarding); tanpa order atau pembayaran.
3. Customer masuk ke dashboard, memilih tema, dan mengisi konten undangan.
4. Customer melihat preview, menambahkan tamu, dan mempublikasikan undangan setelah memenuhi syarat.
5. Customer membagikan tautan umum atau tautan personal melalui WhatsApp/copy link.
6. Tamu membuka undangan, melihat informasi acara, dan mengirim RSVP/ucapan.
7. Customer memonitor respons; undangan dapat diperbarui selama akses aktif; kebijakan masa aktif pilot masih terbuka.

Proses registrasi dan awal/akhir masa aktif belum diputuskan final. Alur di atas adalah baseline yang diusulkan untuk pilot; pembayaran tidak menjadi prasyarat.

## 7. Functional requirements

Priority: **P0** = wajib untuk Free Pilot; **P1** = peningkatan setelah pilot. **Deferred** = tidak diimplementasikan sebagai fitur aktif pada pilot; extension point saja.

### 7.1 Admin Platform

| ID | Module | Requirement (P0 unless marked Deferred) |
|---|---|---|
| ADM-01 | Dashboard | Menampilkan jumlah customer, undangan aktif, dan ringkasan status undangan dengan periode yang jelas. |
| ADM-02 | Customer Management | Membuat, mencari, melihat, mengubah, mengaktifkan, dan menangguhkan akun customer. |
| ADM-03 | Wedding Management | Melihat daftar undangan, owner, tema, status, masa aktif, dan preview; menangguhkan atau mengaktifkan kembali undangan sesuai eligibility. |
| ADM-04 | Theme Management | Mengelola metadata, thumbnail, preview, kompatibilitas, dan status ketersediaan tema yang telah diimplementasikan developer. |
| ADM-05 | Pricing Configuration | Deferred — batas domain untuk paket, harga IDR, masa aktif, dan entitlement; tidak wajib menyediakan UI pricing aktif selama pilot. |
| ADM-06 | Payment Management | Deferred — payment, billing dan wallet belum aktif; tidak perlu transaksi dummy atau integrasi provider. |
| ADM-07 | Audit | Mencatat tindakan penting seperti aktivasi gratis, perubahan status tema, dan penangguhan akun/undangan beserta actor dan timestamp. |

### 7.2 Customer Platform

| ID | Module | Requirement (P0 unless marked Deferred) |
|---|---|---|
| CUS-01 | Dashboard | Menampilkan status undangan, masa aktif jika ditetapkan, countdown, jumlah tamu, dan ringkasan RSVP. |
| CUS-02 | Wedding Theme | Browse, preview, dan memilih/mengganti tema yang tersedia untuk aksesnya tanpa kehilangan konten yang kompatibel. |
| CUS-03 | Invitation Editor | Mengubah informasi pasangan, jadwal, lokasi, pesan, foto, dan section opsional melalui structured form. |
| CUS-04 | Preview & Publish | Preview draft, memvalidasi field wajib, publish, dan memperbarui undangan publik setelah perubahan disimpan/dipublikasikan sesuai alur. |
| CUS-05 | Guest Management | Tambah, ubah, cari, kelompokkan, dan hapus/arsipkan tamu dengan perlindungan histori RSVP. |
| CUS-06 | Guest Monitoring | Melihat status pending, attending, not attending, jumlah orang yang dikonfirmasi, dan ucapan. |
| CUS-07 | Easy Share | Membuat link personal berbasis wedding slug dan guest slug, menyalin link, dan membuka WhatsApp dengan pesan personal; otorisasi RSVP terpisah dari slug. |
| CUS-08 | Media | Upload, preview, ganti, dan hapus media milik sendiri sesuai batas media pilot dan referensi konten. |
| CUS-09 | My Package | Deferred — informasi paket dan pembayaran untuk fase komersial; status akses pilot dapat tampil di dashboard. |

### 7.3 Public Invitation

| ID | Requirement (P0 unless marked Deferred) |
|---|---|
| PUB-01 | Menampilkan undangan published dan eligible melalui slug unik yang stabil. |
| PUB-02 | Menampilkan nama penerima jika guest slug cocok dengan undangan; tautan umum tetap dapat dibuka. Slug bukan bukti identitas atau otorisasi RSVP. |
| PUB-03 | Menampilkan informasi acara, lokasi/map link, countdown, galeri dan section yang diaktifkan. |
| PUB-04 | Mendukung RSVP tanpa akun; validasi jumlah peserta, status kehadiran, dan batas tamu jika ditetapkan. |
| PUB-05 | Mendukung ucapan, dengan validasi input dan perlindungan spam; customer dapat menyembunyikan ucapan yang tidak diinginkan. |
| PUB-06 | Draft tidak dapat diakses publik. Undangan expired/suspended menampilkan halaman status yang sesuai tanpa membocorkan konten privat. |
| PUB-07 | Mobile-first, dapat dibagikan, memiliki metadata yang sesuai, serta menyediakan kontrol musik jika fitur aktif. |

### 7.4 P1 / deferred backlog

Pricing UI, checkout, manual payment, payment gateway, wallet/billing, bulk import/export CSV tamu, reminder RSVP, advanced section customization, analitik tambahan, custom domain, dan perluasan jenis acara. Prioritasnya ditinjau setelah validasi pilot.

## 8. Dynamic Invitation Engine

Konten dipisahkan dari presentation layer. Tema adalah komponen yang menerima data undangan dari kontrak yang sama. Customer mengedit konten, bukan kode tema. Admin mengelola tema yang telah dikembangkan; admin tidak dapat mengunggah kode executable melalui dashboard.

| Section | Content | Requirement |
|---|---|---|
| Cover | Nama pasangan, judul, foto opsional | Required |
| Couple | Nama pasangan; biodata, foto, keluarga opsional | Required |
| Event | Nama acara, tanggal, jam, zona waktu, lokasi, map link | Minimal satu acara |
| Countdown | Waktu acara utama | Derived / optional display |
| Love Story | Cerita dan milestone | Optional |
| Gallery | Foto | Optional |
| Gift | Informasi hadiah/rekening yang diizinkan customer | Deferred untuk pilot sebagai default usulan; bukan wallet platform |
| RSVP & Wishes | Form, pengaturan visibilitas | Optional section, capability wajib tersedia |
| Music | Track berlisensi atau media yang customer berhak gunakan | Optional |
| Closing | Pesan penutup | Optional |

Section opsional dapat ditampilkan/disembunyikan jika tema mendukung. Konten yang tidak didukung oleh tema baru dipertahankan, bukan dihapus. Preview harus memberi tahu customer jika ada section yang tidak akan tampil. Arbitrary custom fields, pengaturan urutan section bebas, dan perubahan layout belum dikunci sebagai pilot; baseline adalah structured editor dengan field yang dapat dikustomisasi.

Preview draft dipisahkan dari versi publik. Perubahan ke draft tidak mengganti snapshot publik sampai publish/update berhasil. Metadata tema dan kompatibilitas harus dijaga agar tema yang dinonaktifkan untuk pemilihan baru tidak merusak undangan yang sudah aktif.

## 9. Business rules and lifecycle

### Invitation lifecycle (proposed)

`DRAFT → PUBLISHED → EXPIRED` dengan `SUSPENDED` sebagai kondisi blokir yang dapat diterapkan admin. Customer dapat melakukan unpublish (kembali ke draft). Admin dapat melepas penangguhan bila undangan masih eligible; expired membutuhkan perpanjangan/aktivasi sesuai aturan yang nantinya ditetapkan. Jika menggunakan state tersimpan terpisah dari eligibility, public availability dihitung dari status publikasi, status akun, aktivasi gratis, dan masa aktif jika ditetapkan.

- Publish memerlukan akun aktif, akses pilot eligible, tema valid, dan field wajib lengkap.
- Slug unik secara global; perubahan setelah publish perlu kebijakan redirect dan bukan baseline pilot.
- Pilot menggunakan akses gratis; tidak membutuhkan order, payment record, atau wallet balance.
- Future commercial extension: snapshot harga/entitlement, transaksi terpisah dari publication, dan aktivasi berbasis pembelian. Tidak perlu tabel atau UI transaksi lengkap pada pilot.
- Jumlah undangan per customer dan masa aktif pilot masih terbuka; model ownership tidak boleh mengunci desain pada transaksi berbayar.
- Expiry tidak boleh bergantung pada job terjadwal saja; public request memeriksa eligibility. Retensi data dan renewal masih perlu ditentukan.

### Guest & RSVP

- Link umum: `https://temukala.craftbygrace.com/aditya-anindya`.
- Link personal: `https://temukala.craftbygrace.com/aditya-anindya/budi-dan-keluarga`.
- Wedding slug unik global; guest slug unik dalam satu invitation. Nama sama ditangani dengan suffix (mis. `budi-2`, proposed). Nama pada URL dapat dibagikan dan bukan informasi privat. Tidak ada direktori tamu publik.
- Guest slug hanya personalisasi, bukan credential. Mekanisme otorisasi RSVP (mis. token acak tambahan yang terikat pada invitation dan guest) harus ditentukan sebelum implementasi; slug saja tidak memberi hak menulis RSVP milik tamu.
- Satu respons RSVP efektif per guest terdaftar; update respons tidak menggandakan hitungan. Kebijakan RSVP tamu umum masih perlu diputuskan.
- Jumlah tamu terdaftar berbeda dari jumlah orang yang dikonfirmasi hadir; dashboard menampilkan keduanya secara terpisah.
- Klik tombol WhatsApp tidak berarti pesan terkirim atau terbaca. Jangan melabeli metrik tersebut sebagai delivery/read receipt.

## 10. Technical foundation

**Confirmed:** TanStack Start full-stack, Cloudflare Workers, dua management platforms dalam satu produk, tanpa Playwright.

**Proposed implementation:** TypeScript, React, TanStack Router/Query/Form, Cloudflare D1 + Drizzle, R2 untuk media, Better Auth, Zod, Tailwind CSS, Bun, Biome, dan Vitest. Manual browser/mobile UAT untuk pilot; Playwright tidak masuk scope. Kompatibilitas dependency dengan Workers harus divalidasi saat foundation; ini bukan keputusan library final.

Satu repository, satu aplikasi, modular monolith, multi-tenant secara logis. Server Functions untuk business operations dan Server Routes bila diperlukan. D1 menyimpan data terstruktur; R2 menyimpan media, bukan binary di database. Tanpa VPS dan tanpa deployment individual per customer.

Conceptual data domains (bukan schema final): Users/Sessions, Customers, Invitations, Invitation Content/Revisions, Themes, Access Grants, Guests, RSVP, Wishes, Media, Audit Logs. Future-only domains: Packages/Entitlements, Orders/Payments, Billing/Wallet.

Proposed routes: `/`, `/themes`, `/login`, `/admin/*`, `/dashboard/*`, `/$weddingSlug`, `/$weddingSlug/$guestSlug`. Reserved slug seperti `admin`, `dashboard`, dan `api` tidak boleh dipakai customer.

## 11. Non-functional requirements

| Area | Proposed pilot requirement |
|---|---|
| Security | Server-side role/ownership validation, secure sessions, input validation, rate limiting, anti-spam; signed/authorized media mutations. |
| Privacy | Minimize guest data; no public guest directory; protect private/draft media and tokens; minimize or redact guest names from logs/analytics where feasible; define retention/deletion and customer consent. |
| Performance | Target public mobile p75 LCP ≤ 2.5 s under representative conditions; optimize/lazy-load media; avoid unnecessary polling and unindexed scans. Measure before launch. |
| Reliability | Prevent duplicate writes from retries; validate publish atomically; backup/restore procedure and error monitoring. |
| Accessibility | Target WCAG 2.2 AA for core flows; keyboard navigation, labels, contrast, reduced-motion support. |
| Cost control | Media size/count quotas, indexed D1 queries, monitoring Worker/D1/R2 usage, and safe caching without leaking personalized content (cache by appropriate path or avoid shared caching for personalized responses). |
| Compatibility | Responsive mobile/desktop, smoke tests on common Android/iOS browsers and desktop. |

These are proposed acceptance targets, not measured results or a claim of current compliance.

## 12. Free Pilot acceptance criteria

| ID | Scenario | Pass condition |
|---|---|---|
| AC-01 | Customer onboarding | Admin creates/activates customer and grants free pilot access; customer can log in. |
| AC-02 | Tenant isolation | Customer A cannot read/update Customer B's invitations, media, guests, even via direct server request. |
| AC-03 | Theme switching | Customer changes compatible theme; data stays intact and preview reflects the new theme. |
| AC-04 | Publishing | Incomplete or ineligible invitation cannot publish; valid invitation opens publicly after publish. |
| AC-05 | Draft safety | Unsaved/unpublished edits do not leak into public invitation; published update is visible once successful. |
| AC-06 | Personal links | Valid wedding/guest slug shows intended display name; invalid or cross-invitation combinations do not expose unrelated records; RSVP authorization is separately enforced. |
| AC-07 | RSVP | Guest submits/updates RSVP; counts reflect effective responses without duplication. |
| AC-08 | Free access | Pilot user can publish without order, payment, wallet, or billing configuration. |
| AC-09 | Guest authorization | Guessing another guest slug alone does not authorize RSVP updates; retries do not duplicate responses. |
| AC-10 | Expiry/suspension | Ineligible invitation cannot expose private content even via a previously cached URL. |
| AC-11 | Mobile & media | Core invitation, editing, sharing, and RSVP work on supported mobile browsers; invalid/excess upload rejected. |
| AC-12 | Operations | Admin can inspect customer/wedding records; critical changes have audit entries. |

## 13. Success metrics (initial targets, not forecasts)

| Metric | Proposed initial target |
|---|---|
| Publish conversion | ≥ 70% of activated pilot users publish within 7 days |
| Time to first publish | Median ≤ 30 minutes of active setup time, excluding asset preparation |
| Self-service completion | ≥ 80% of publishing customers finish without manual admin content editing |
| RSVP reliability | ≥ 99% successful valid submission attempts, excluding intentional validation/rate-limit rejections |
| Public performance | Meet proposed mobile p75 LCP target |

Instrument privacy-conscious events and define measurement windows before launch. Small pilot sample: report actual counts, feedback and issues alongside ratios; commercial targets are deferred.

## 14. Delivery roadmap (no dates committed)

| Phase | Deliverable |
|---|---|
| 00 | Foundation, deployment, database/storage bindings, auth and access control |
| 01 | Admin customers, free access, wedding and theme management |
| 02 | Invitation content contract, lifecycle, public rendering, first themes |
| 03 | Customer dashboard, structured editor, preview/publish, media |
| 04 | Guest management, personal sharing, RSVP/wishes, monitoring |
| 05 | Landing, theme catalog, free pilot onboarding |
| 06 | Security, performance, backup/restore, manual UAT and pilot launch |

## 15. Open decisions before detailed design

| Decision | Suggested MVP baseline | Status |
|---|---|---|
| Onboarding | Admin provisions free pilot accounts | Open |
| Package pricing, payment & wallet | Commercial phase only; preserve extension points | Deferred |
| Activation & expiry | Define free access start/end, duration and retention; no payment dependency | Open |
| Custom fields | Structured fields and optional sections; no arbitrary schema/layout at first | Open |
| Public RSVP | Guest slug for display; independent RSVP authorization; determine whether general link accepts RSVP | Open |
| Slug & invitation count | Stable wedding/guest slugs; invitation count per pilot user TBD | Open |
| Theme scope | Define initial theme count and compatibility rules | Open |
| Privacy & media | Retention, deletion, music licensing, visibility of wishes and gifts | Open |
| Brand & UX | Final visual identity, sitemap/menu labels, mobile editor interaction | Open |

## 16. Definition of Free Pilot done

Free Pilot is ready for release when one complete journey from free customer provisioning to invitation publishing, personalized sharing and RSVP works end-to-end; all P0 acceptance scenarios pass (manual browser UAT and applicable automated non-Playwright tests); no unresolved critical security/data-isolation defects remain; operational backup, rollback and monitoring procedures are verified; and business decisions needed for launch are approved.

This PRD is a working draft. Confirmed: brand, TanStack Start, Cloudflare direction, two management platforms, free pilot, no active payment/wallet, no Playwright, and custom subdomain with personalized path. Commercial modules are deferred, not cancelled. Other scope additions, targets and implementation choices are proposals pending approval. Wedding gift display is not the same as a platform wallet; its inclusion in the pilot remains open. Brainstorming and product decisions precede implementation by Opus and Sol.


## Revision history

- v0.1 — Initial commercial MVP draft.
- v0.2 — Free Pilot scope; remove Playwright; defer pricing/payment/wallet; define custom subdomain and guest path; adjust onboarding, acceptance criteria and roadmap. Proposed security and lifecycle details remain subject to product review.
