# Temukala — Brand Guidelines v1.0

**Brand system:** Satu Titik · 5 December 2026  
**Audience:** designer, developer, and content owner  
**Status:** approved creative direction; vector reconstruction and implementation defaults in this kit are a first release for owner review.

## 01 / Foundation

Temukala adalah studio undangan digital yang membantu pasangan Indonesia membuat, menerbitkan, dan membagikan undangan pernikahan secara mandiri. Brand harus modern, hangat, elegan, personal, dan mudah digunakan. Saat ini pilot gratis dengan akun yang disiapkan admin; jangan menawarkan pembelian, checkout, atau pendaftaran publik yang belum tersedia.

- **Tagline:** Setiap temu, punya cerita.
- **Creative direction:** Satu Titik — dua perjalanan bertemu dalam satu momen.
- **Positioning:** Contemporary digital invitation studio; premium but approachable.
- **Market:** Indonesia; bahasa utama Bahasa Indonesia.
- **Brand architecture:** landing page dan katalog tema menggunakan identitas Temukala; customer dashboard dan admin menggunakan sistem UI yang sama, lebih netral dan fungsional. Undangan publik menggunakan identitas tema pasangan, bukan palet brand yang dipaksakan. Temukala hanya hadir sebagai signature kecil. Tidak ada endorsement “by Craft by Grace” dalam aset sampai disetujui.

## 02 / Logo system

Master vektor: `logos/svg/temukala-horizontal-brand.svg`. Simbol menggunakan dua bidang sama dengan sudut diagonal, offset 65/51 pada bidang 100 × 88 unit. Total bounding box simbol 165 × 139. Bentuk biru berada di kiri atas, Warm Neutral di kanan bawah. Gap harus tetap terbaca; jangan rapatkan atau gabungkan. Wordmark khusus direkonstruksi dari referensi Satu Titik dengan huruf geometris, single-storey a, dan proporsi yang mengikuti konsep Outfit SemiBold. Master SVG memakai path, bukan teks, image embed, atau font eksternal. Jangan mengetik ulang wordmark untuk menggantikan logo.

| Variant | Use |
| --- | --- |
| Horizontal brand | Header website, dashboard, default brand lockup |
| Stacked brand | Hero brand, presentasi, stationery, ruang persegi |
| Symbol only | Favicon, social avatar, compact signature |
| Wordmark only | Space-constrained header atau footer; selalu sertakan accessible name jika logo merupakan link |
| Black / white | Printing dan invitation footer pada tema yang berbeda |
| Reverse | White + Warm Neutral di atas Slate Blue atau latar gelap solid |
| Slate | Satu warna Slate Blue di atas latar terang, ketika detail warna kedua terlalu halus |

**Clear space:** x = 1/2 lebar simbol pada lockup. Ukur dari batas artwork; pertahankan minimal x di setiap sisi dari teks, logo lain dan tepi kontainer. Untuk wordmark-only gunakan x = 1/2 tinggi huruf kapital. Favicon/social avatar memiliki padding yang ditentukan di file, bukan aturan clear space layout umum.

**Minimum size:** symbol umum 24 px lebar; favicon khusus 16/32 px; wordmark-only 80 px lebar; horizontal tanpa tagline 120 px lebar. Untuk lockup dengan tagline, 120 px adalah batas diagram yang disetujui, tetapi gunakan **340 px atau lebih** untuk horizontal, atau **260 px atau lebih** untuk stacked, serta pastikan tagline minimal 12 px; jika tidak cukup, hilangkan tagline. Template tagline SVG memerlukan Plus Jakarta Sans aktif saat render; belum menjadi master outlined. Gunakan master tanpa tagline untuk ekspor font-independent dan tambahkan tagline sebagai teks HTML jika dibutuhkan.

**Do:** gunakan SVG resmi, jaga proporsi, pilih monokrom pada foto atau tema undangan, gunakan latar solid jika kontras tidak memadai, simpan versi PNG transparan untuk kebutuhan non-SVG.

**Don't:** stretch, rotate, swap color positions, add shadows/gradients, outline, apply texture, crop the logo, change letter spacing, or retype it. Jangan gunakan Warm Neutral sendiri untuk teks atau essential controls di atas Off-White.

## 03 / Color system

| Color | HEX | Role |
| --- | --- | --- |
| Slate Blue | #30496A | Primary, headings, CTA, focus, mark |
| Off-White | #F4F3EF | Brand canvas, landing page |
| Pale Blue-Gray | #DCE3EA | Secondary surface, selection, subtle graphics |
| Warm Neutral | #C8BDAA | Decorative accent, second form, photo direction |
| Ink | #232830 | Main text |

Slate Blue menggantikan warna awal #34465D. Default proportion 60/20/10/5/5 (Off-White/Slate/Pale/Warm/Ink) adalah panduan komposisi, bukan kewajiban tiap screen. White #FFFFFF untuk card, destructive #A63C3C untuk aksi destruktif. Jangan menjadikan Warm Neutral sebagai CTA primer.

WCAG contrast hasil perhitungan sRGB: White on Slate 9.18:1; Ink on Off-White 13.34:1; Slate on Pale 7.09:1; Ink on Warm 7.98:1; Slate on Off-White 8.27:1; muted foreground #566170 on #E9E8E4 5.13:1. Warm on Off-White 1.67:1: hanya dekorasi. Border dekoratif dapat lebih halus; input boundary #7F8998 memiliki kontras >3:1 pada putih. Tetap uji setiap screen dan state, fokus keyboard, serta kontrol yang menumpuk di atas gambar. Jangan hanya mengandalkan warna untuk status.

## 04 / Typography

**Outfit**: heading, display, marketing, section title. Weight 500–700, hero 600–700. **Plus Jakarta Sans**: body, navigation, forms, buttons, tables, dashboard/admin and microcopy. Weight 400–700. Wordmark khusus tidak diganti oleh live text Outfit.

| Role | Family / weight | Desktop → mobile | Line height |
| --- | --- | --- | --- |
| Hero | Outfit 600–700 | 64 → 40 px | 1.10 |
| H1 | Outfit 600–700 | 48 → 32 px | 1.15 |
| H2 | Outfit 600 | 36 → 26 px | 1.25 |
| H3 | Outfit 500–600 | 24 → 22 px | 1.35 |
| Dashboard page title | Plus Jakarta Sans 700 | 28 → 24 px | 1.30 |
| Body | Plus Jakarta Sans 400 | 16 px | 1.50 |
| UI / button | Plus Jakarta Sans 500–600 | 14 px | 1.45 |
| Caption | Plus Jakarta Sans 500 | 12 px | 1.50 |

Hero tracking mulai -0.035em; jangan rapatkan body. Load WOFF2 dari sumber font resmi (Outfit, Plus Jakarta Sans), self-host subset Latin yang diperlukan, gunakan font-display swap. Jangan menyertakan banyak font/weight yang tidak dipakai; invitation theme maksimal dua keluarga. Font files tidak termasuk paket. Jangan gunakan typography fallback sebagai brand asset master. Tagline pada template SVG memerlukan font aktif. 

Official resources: https://fonts.google.com/specimen/Outfit · https://fonts.google.com/specimen/Plus+Jakarta+Sans.

## 05 / Graphic language

1. **Meeting Shapes**: dua bentuk logo diperbesar, crop di tepi canvas sebagai supergraphic. Gunakan untuk hero marketing, banner, section transition; tidak untuk dekorasi berulang di dashboard. Satu komposisi utama per viewport. Sisakan ruang negatif yang cukup untuk headline.
2. **Temu Pattern**: bentuk berulang di tile 220 × 184; warna Pale dan Warm pada canvas Off-White. Gunakan untuk background kosong, stationery, atau footer marketing. Jangan letakkan teks utama di area pattern penuh; berikan bidang solid.
3. **Signature Frame**: siluet rounded opposing corners dengan rasio 4:5 untuk portrait/imagery. Gunakan satu frame utama per komposisi; jangan mask semua thumbnail. Siapkan rectangle alternatif ketika crop memotong wajah.
4. **Temu Divider**: separator dekoratif dua garis dan simbol kecil, gunakan hemat untuk editorial/marketing. Tidak menggantikan heading atau struktur semantik.
5. **Composition**: editorial whitespace, rhythm 8 px, alignment yang konsisten; primary CTA tunggal. Dashboard mengutamakan grid, tabel, form, dan hierarchy; graphic language hanya pada empty state/onboarding yang relevan.

Motion: brand mark boleh muncul sebagai dua bentuk masuk perlahan untuk materi promosi, maksimum sekitar 350 ms pada UI, transform/opacity saja, tanpa menahan konten. Public invitation themes boleh memiliki opening sequence 0.6–1.2 s yang dapat dilewati; reduce motion harus dihormati. Tidak ada gradien atau glow pada product screens.

## 06 / Photography art direction

**Principle: real moments, quiet elegance.** Fotografi menjadi medium emosi; identitas geometris menjadi struktur. Jangan menggunakan dekorasi generik pernikahan, representasi agama/daerah sebagai default, atau gambar yang mengesankan tema tertentu berlaku bagi semua pasangan.

| Element | Direction | Avoid |
| --- | --- | --- |
| Light | Soft daylight, open shade, window light, exposure natural | Hard flash, overly warm filters, dramatic HDR |
| Color | Neutral whites, slate accents, linen, natural skin tones | Heavy blue/orange grading, skin whitening, extreme desaturation |
| Subjects | Couple interactions, candid laughter, gestures/hands, quiet details | Stiff stock poses, ring/dove motifs as default identity |
| Composition | 4:5 portrait, generous negative space, close and wide mix | Cropped faces, subject behind text, same pose repeated |
| Texture | Paper, woven fabric, natural flowers, subtle architecture | Fake foil/glitter, heavy effects, oversharpening |
| Representation | Indonesian couples across backgrounds; inclusive, permission-based | Assuming religion, ethnicity, attire, or ceremony format |

**Shot list for landing:** one candid hero pair (landscape 3:2 or 16:9, subject on right, empty left for copy), one intimate portrait (4:5), one gesture/detail (4:5), one venue/environment wide shot (16:9), theme mockups with neutral stationery. Keep photo backgrounds clean, maintain natural skin texture. Prefer real commissioned or licensed images. Obtain consent/rights; do not use actual client or guest photos in marketing without permission. Couple-uploaded invitation photos remain theme-specific and should not be repurposed.

**Web treatment:** use 4:5 Signature Frame only when the face remains intact; standard 3:2 or 16:9 crops elsewhere. Use `object-position`/focal point metadata; ensure text sits on a solid background or tested overlay. Export AVIF/WebP variants with dimensions, responsive `srcset`, lazy-load below fold. Starter budgets: hero 100–250 KB (responsive 768/1280 widths), thumbnails 40–90 KB, avoid loading full gallery on initial view. Test p75 mobile LCP ≤2.5 s; these budgets are targets, not measured deployment results.

## 07 / Brand voice & copywriting

**Warm, clear, respectful.** Bahasa Indonesia yang alami, bukan terjemahan literal. Marketing gunakan “kamu” secara ringan; tidak terlalu akrab. Product UI gunakan kalimat netral atau “Anda” saat menyapa (mis. “Undangan Anda”), hindari perubahan sapaan di satu surface. Undangan publik gunakan bahasa pasangan; fallback cover “Kepada Yth. [nama tamu]”. Gunakan bahasa Indonesia pada CTA, pertahankan istilah teknis yang benar (RSVP bisa dijelaskan sebagai konfirmasi kehadiran).

- **Tagline:** Setiap temu, punya cerita.
- **Descriptor:** Studio undangan digital untuk momen bermakna.
- **Landing hero:** Setiap temu, punya cerita.
- **Supporting copy:** Buat undangan pernikahan yang personal, bagikan kepada orang terkasih, dan kelola konfirmasi kehadiran dalam satu tempat.
- **Pilot CTAs:** Jelajahi tema · Masuk. Jangan tampilkan “Beli sekarang”, “Daftar gratis”, atau janji akses umum jika belum didukung.
- **Product verbs:** Pilih tema · Simpan draf · Pratinjau · Terbitkan undangan · Salin tautan · Bagikan via WhatsApp · Tambah tamu · Arsipkan.

| State | Copy |
| --- | --- |
| Empty guest list | Belum ada tamu. Tambahkan tamu untuk membagikan undangan secara personal. |
| Saved draft | Draf berhasil disimpan. |
| Publish confirmation | Terbitkan undangan? Undangan akan dapat dibuka melalui tautan yang Anda bagikan. |
| Published | Undangan telah diterbitkan. |
| Copy success | Tautan berhasil disalin. |
| Required field | Isi nama tamu terlebih dahulu. |
| Network failure | Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi. |
| RSVP success | Terima kasih. Konfirmasi kehadiran Anda telah diterima. |
| Draft / expired / suspended public | Undangan belum tersedia. Silakan hubungi pengirim undangan. |
| Archive confirmation | Arsipkan tamu ini? Data tamu tidak lagi tampil dalam daftar aktif. |

Use “Simpan” for reversible edits, “Terbitkan” for a public action, and “Arsipkan” for non-destructive removal. Only say an action succeeded after server confirmation. Do not expose private invitation details on unavailable routes. Avoid hyperboles (“paling sempurna”, “100% tanpa kendala”), excessive exclamation marks, guilt-based conversion copy, or religious greetings applied to everyone.

## 08 / Developer handoff

Use Tailwind v4 + shadcn/ui semantic CSS variables, `development/temukala.tokens.css` and `tokens.json` as starter baseline. Add `font-display` for marketing/display headings; `font-sans` for product UI. Scope independent invitation theme variables inside theme container; never overwrite global platform :root. Dark mode is not approved; do not infer a final dark UI from reversed logo variants.

Default radius 10px (0.625rem), card surface White, platform background Off-White, visible focus ring Slate. Touch controls target at least 44px. Do not apply marketing supergraphics in data-heavy screens.

Suggested project paths (adjust to actual monorepo structure):

```
public/brand/temukala-horizontal-brand.svg
public/brand/temukala-symbol-brand.svg
public/brand/temukala-horizontal-white.svg
public/favicon.svg
public/favicon.ico
public/favicon-16x16.png
public/favicon-32x32.png
public/apple-touch-icon.png
public/og-brand.png
src/styles/temukala.tokens.css
```

Use the included `head-assets.html` example for root marketing page metadata. Each public invitation needs its own privacy-safe OG metadata; avoid guest names in shared social previews unless explicitly required and approved. The supplied default OG is a brand-only template; the photo mockup in the concept board is not an actual customer photograph.

### Validation & remaining decisions

- SVG master and variants are hand-drawn outlines based on the approved generated board; artwork is visually reconstructed, not extracted exact font glyphs. No embedded font or raster in logo masters. PNGs have transparent backgrounds. Inspect actual implementation placement before release.
- Favicon SVG, PNG 16/32/48, ICO, Apple touch 180, avatar 1080 square and OG 1200 × 630 are actual rendered files. The SVG tagline templates are live-text assets and require the locked font; no fallback-rendered PNG is shipped for them. Social OG uses brand-only graphic without a photo; add a photo-led version only with authorized photography.
- Guidelines and non-brand PDF prose use a local document font because the two brand typefaces were unavailable in the generation environment; the logo artwork is vector-derived and the app must use the locked families. Font files are not included.
- Trademark/market clearance, owner approval of the reconstructed master outlines, final photography assets, real-device WhatsApp preview, browser accessibility, and actual LCP testing are separate release checks. No claims of these tests are made.
- File structure, UI secondary tokens, copy samples, visual proportions and motion are implementation proposals unless already approved. Maintain the locked primary color, palette, logo concept, and font families.
