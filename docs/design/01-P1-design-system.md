# Temukala — P1 Design System Summary (design handoff)

- **Status:** P1 done (2026-12-06). Source of truth for designing Temukala screens in Figma (e.g. via the figcraft MCP).
- **Code is the reference:** every value below exists in the repo. Name Figma variables and components exactly as in code so design and implementation map 1:1.
- **Sources:** `docs/brand/BRAND_GUIDELINES.md` (brand kit v1.0 "Satu Titik"), `src/styles/temukala.tokens.css`, `src/styles.css`, `src/shared/ui/*`, `src/shared/components/*`.

## 1. Scope and surfaces

| Surface | Identity | Notes |
|---|---|---|
| Admin platform (`/admin`) and customer dashboard (`/dashboard`) | Temukala platform UI: neutral, functional | Designed in P1; this document |
| Landing + theme catalog (`/`, `/themes`, M12) | Temukala brand, more expressive | Supergraphics allowed here only |
| Public wedding invitation (`/$weddingSlug`, M3/M4) | **The couple's theme**, not the platform palette | Temukala appears only as a small signature; theme tokens are scoped to the theme container |

**Light mode only.** Dark mode is not approved (brand §08). Do not design dark variants.

## 2. Color tokens (Figma variables)

Create one Figma variable collection `temukala/platform` with these names and values (they match the CSS variables in `src/styles/temukala.tokens.css`).

### Brand palette (locked)

| Variable | Hex | Role |
|---|---|---|
| `brand-slate-blue` | `#30496A` | Primary, headings, CTA, focus, logo mark |
| `brand-off-white` | `#F4F3EF` | Platform canvas |
| `brand-pale-blue-gray` | `#DCE3EA` | Secondary surface, selection, active nav |
| `brand-warm-neutral` | `#C8BDAA` | **Decoration only** (never text or essential controls on off-white: 1.67:1) |
| `brand-ink` | `#232830` | Main text |

### Semantic tokens (shadcn/ui names)

| Variable | Hex | Use |
|---|---|---|
| `background` | `#F4F3EF` | Page background |
| `foreground` | `#232830` | Body text |
| `card` / `popover` | `#FFFFFF` | Cards, dialogs, menus |
| `card-foreground` / `popover-foreground` | `#232830` | Text on cards |
| `primary` | `#30496A` | Primary button, links, active states |
| `primary-foreground` | `#FFFFFF` | Text on primary |
| `secondary` / `accent` | `#DCE3EA` | Secondary button, hover/selected surfaces |
| `secondary-foreground` / `accent-foreground` | `#30496A` | Text on secondary |
| `muted` | `#E9E8E4` | Muted surfaces, neutral badges |
| `muted-foreground` | `#566170` | Secondary text (5.1–6.3:1 on the surfaces used) |
| `destructive` | `#A63C3C` | Destructive actions only (delete). Archive is **not** destructive |
| `destructive-foreground` | `#FFFFFF` | Text on destructive |
| `border` | `#DADBD7` | Hairlines, dividers |
| `input` | `#7F8998` | Input borders (>3:1 on white) |
| `ring` | `#30496A` | Focus ring |

### Derived (implementation proposals, not in the brand kit)

| Variable | Value | Notes |
|---|---|---|
| `sidebar` | `#E8E8E4` | off-white mixed with 5% ink (oklab); AppShell frame |
| `sidebar-border` | `#CECFCC` | border mixed with 6% ink |
| `sidebar-accent` | `#DCE3EA` | Active nav item |
| `sidebar-primary` / `sidebar-ring` | `#30496A` | |
| `chart-1…5` | `#30496A`, `#C8BDAA`, `#566170`, `#7F8998`, `#DCE3EA` | Not used yet |
| Overlay (dialog/sheet backdrop) | `foreground` at 20% | No blur / glass |

Composition guide (not a per-screen rule): Off-White 60 / Slate 20 / Pale 10 / Warm 5 / Ink 5.

## 3. Typography

Fonts are self-hosted (`@fontsource-variable`). In Figma use the same families.

- **Plus Jakarta Sans** (`font-sans`): all product UI — body, navigation, forms, buttons, tables, dashboard/admin titles.
- **Outfit** (`font-display`): marketing/display headings only (landing, catalog). Not in the dashboard.
- The wordmark is a custom vector; never retype it with Outfit.

| Style (Figma text style) | Family / weight | Desktop → mobile | Line height |
|---|---|---|---|
| `display/hero` | Outfit 600–700 | 64 → 40 px, tracking −0.035em | 1.10 |
| `display/h1` | Outfit 600–700 | 48 → 32 px | 1.15 |
| `display/h2` | Outfit 600 | 36 → 26 px | 1.25 |
| `display/h3` | Outfit 500–600 | 24 → 22 px | 1.35 |
| `ui/page-title` | Plus Jakarta Sans 700 | 28 → 24 px | 1.30 |
| `ui/section-title` | Plus Jakarta Sans 600 | 18 px | 1.35 |
| `ui/body` | Plus Jakarta Sans 400 | 16 px | 1.50 |
| `ui/label-button` | Plus Jakarta Sans 500–600 | 14 px | 1.45 |
| `ui/caption` | Plus Jakarta Sans 500 | 12 px | 1.50 |

Numbers in stats, tables, dates and counts use tabular figures. Sentence case everywhere; no all-caps headings.

## 4. Space, radius, elevation

- **Spacing:** 8 px rhythm (4 px for tight pairs). Common gaps: 8 (tight), 16 (group), 24 (section), 40–64 (page sections).
- **Radius:** base `radius` = 10 px → `sm` 6, `md` 8, `lg` 10, `xl` 14 px. Cards and dialogs use `xl`; buttons and inputs `lg`; badges are pills.
- **Elevation:** cards/tables use a 1 px hairline (`foreground` at 10%), no shadow. Shadows only on floating layers (dropdowns, sheets). No gradients or glow on product screens.
- **Containers:** page content max 1152 px (`max-w-6xl`); forms and prose max ~640 px; dialogs max 384 px wide.

## 5. Interaction rules

- **Touch targets:** controls are 40 px tall with a mouse and **44 px on touch devices** (buttons, inputs, menu items, nav items, sidebar trigger).
- **Focus:** always visible 2 px Slate ring with a 2 px offset, also on invalid and destructive controls.
- **One primary action per region** (page header, dialog, empty state).
- **Disabled:** 50% opacity. Pending buttons show a spinner + label (e.g. "Memproses…").
- **Motion (dashboard):** ≤ 350 ms, transform/opacity only. Enter `cubic-bezier(0.16,1,0.3,1)`, exit `cubic-bezier(0.4,0,1,1)` and faster. Toasts 250 ms. `prefers-reduced-motion` removes movement and keeps fades. Invitation themes may use a 0.6–1.2 s skippable opening.
- **Icons:** lucide, 16 px in controls, 20 px standalone; one stroke weight.

## 6. Components

### Primitives (`src/shared/ui`, shadcn "radix-nova", Temukala-tuned)

| Component | Variants / sizes | Notes |
|---|---|---|
| `Button` | `default` (Slate), `outline`, `secondary`, `ghost`, `destructive` (solid #A63C3C), `link`; sizes `sm` 32 px, `default` 40 px, `lg` 44 px, `icon` 40 px (all 44 px on touch) | 14 px label, radius `lg`, icon + label gap 8 px |
| `Input` | default, invalid (`aria-invalid`), disabled | 40 px (44 touch), white fill, `input` border |
| `Badge` | `default`, `secondary`, `muted` (neutral tags), `destructive`, `outline` | Opaque fill, **no border**; status text always present (never color only) |
| `Card` | `default`, `sm` | White, hairline ring, radius `xl`, 16 px padding |
| `Dialog` | — | Centered, max 384 px, title + description + footer (cancel left, primary right) |
| `Sheet` | left/right/top/bottom | Mobile navigation (left) |
| `DropdownMenu` | items, separator, label | Row actions, user menu |
| `Table` | — | Header row 44 px, body rows 48 px, horizontal scroll on small screens |
| `Sidebar` (+ `Breadcrumb`, `Avatar`, `Separator`, `Field`, `Label`, `Sonner` toasts) | — | Building blocks of the composites below |

### Composites (`src/shared/components`)

| Component | What it is | Design notes |
|---|---|---|
| `AppShell` | Layout for `/admin` and `/dashboard`, based on shadcn **sidebar-08 (inset)** | Sidebar 256 px (`sidebar` color) with logo, "Menu" nav group, optional secondary links at the bottom, user menu (avatar initials, name, email → "Keluar"). Content sits on an inset Off-White panel. Header 56/64 px: sidebar toggle + breadcrumb (truncates). Mobile: sidebar becomes a 288 px sheet. **To be tuned** (Yato) |
| `PageHeader` | Page title (h1) + description + actions | Max one primary action; actions wrap under the title on mobile |
| `StatCard` | Label, big value, short context, optional icon | Value 30 px semibold tabular; guest count and attendee count are separate cards |
| `EmptyState` | Icon tile + title + description + one action | White card, centered; copy from brand §07 |
| `DataTable` | Simple table in a white card | Right-aligned numeric columns; renders `EmptyState` when there are no rows |
| `FormField` | Label + control + description + error | Error appears after blur/submit, in `destructive` |
| `ConfirmDialog` | Confirm an action | Stays open with a pending state until the server confirms; shows an inline error on failure; can open from a menu item |
| `BrandLogo` | Official horizontal SVG | Never retyped; min width 120 px |

## 7. Content and language

- **All user-facing text is Indonesian** (strict). Product UI addresses the user as **"Anda"**; marketing may use "kamu" lightly.
- Use the brand verbs: Simpan draf · Pratinjau · Terbitkan undangan · Salin tautan · Bagikan via WhatsApp · Tambah tamu · Arsipkan.
- Show success only after the server confirms. No "Beli sekarang" / "Daftar gratis" during the pilot.
- Reference copy: brand §07 table (empty guest list, publish confirmation, network failure, RSVP success, …).

## 8. Screens that exist (reference for redesign)

| Route | Content | Status |
|---|---|---|
| `/` | Temporary P1 review page: colors, type, buttons/badges, PageHeader + StatCards, DataTable + EmptyState, FormField, ConfirmDialog | Replaced by the landing in M12 |
| `/review/app-shell/ringkasan` (… `tamu`, `tema`, …) | AppShell preview with the PRD dashboard menu: Ringkasan, Undangan saya, Tema, Tamu, RSVP & ucapan, Bagikan | Temporary |
| `/login`, `/invite/$token` | Centered card on Off-White with the logo: sign-in; set password (email shown read-only) | Branch `feat/m1-auth` (M1), pending merge |
| `/admin`, `/dashboard` | AppShell + PageHeader + EmptyState placeholders | Branch `feat/m1-auth` (M1), pending merge |

## 9. Assets

- Available: `public/brand/temukala-horizontal-brand.svg` (master, two leaf shapes: Slate top-left, Warm Neutral bottom-right; keep the gap).
- Missing (needed before launch, P13): symbol-only, white/reverse logo, favicon set (16/32/48, SVG, ICO), apple-touch-icon 180, social avatar, `og-brand.png` 1200×630. The brand board (`docs/brand/asset-preview.png`) shows their intended look.

## 10. Do / don't for new designs

- **Do:** semantic tokens only; one primary action; generous whitespace; real edge cases (long names, 0 items, errors, 360 px width); tabular numbers; visible focus.
- **Don't:** raw palette colors outside the tokens, gradients/glow/glass on product screens, card-in-card nesting, badges with tinted fill + colored border, Warm Neutral as text, Outfit inside the dashboard, supergraphics on data-heavy screens, dark mode.

## 11. Open items for design

- AppShell visual tuning (Yato will review).
- Dashboard information architecture for M7 (editor, theme switch, guests, RSVP, share).
- Invitation theme #1 (M3): its own palette and fonts (max two families), scoped tokens, opening motion, mobile-first at 360–414 px.
