# Invitation themes — authoring guide

Read this before building or changing a theme. It applies to every agent (Claude, Codex, omp) and to designers handing off a design. Themes can look, move and feel completely different; **the contract below never changes**. If a design needs something the contract does not allow, stop and ask Yato (it may need a content-contract change or an ADR).

Reference implementations: `classic/` (warm, light, sans headings) and `elegant/` (formal, dark, serif headings). When in doubt, copy their structure, not their look.

---

## 1. What a theme is

A theme is **one React component that only reads data and renders it**. It never fetches, never mutates, never knows about accounts, guests lists or the database.

```ts
// src/themes/types.ts
type ThemeProps = {
  content: InvitationContent                 // what the customer wrote (content contract v1)
  media: Record<string, ResolvedMedia>       // files referenced by content, keyed by mediaId
  guest?: { displayName: string }            // only on a personal link: show on the cover
  slots?: { rsvp?: ReactNode; wishes?: ReactNode } // forms rendered by the app, placed by the theme
}
```

- `content` is the same for every theme: switching themes never loses data (AC-03). Field meaning: `src/features/content/content.schema.ts`.
- `media` may miss an id (deleted file): skip what is missing, never crash.
- `slots.rsvp` / `slots.wishes` are filled by the route (form on personal links, a note on the general link, a demo note on `/themes/<id>`). A theme only decides **where and in what frame** they appear.

---

## 2. The fixed contract (every theme, whatever the style)

### 2.1 Data and sections
| Rule | How |
|---|---|
| Render every required part | Cover, couple, events (all of them, in order). |
| Optional sections follow `enabled` | `countdown`, `loveStory`, `gallery`, `gift`, `rsvp`, `music`, `closing`: render only when `content.<section>.enabled` (and it has content). |
| Declare what you support | `supportedSections` in `index.ts`. An unsupported enabled section is shown to the customer as "Tidak tampil di tema ini"; keep the list honest. |
| RSVP and wishes | RSVP slot only when `content.rsvp.enabled && slots.rsvp`; wishes slot only when `content.rsvp.enabled && content.rsvp.showWishes && slots.wishes`. |
| Wording (M11) | `content.words` is **optional** (older invitations lack it). Opening paragraph before the couple when `words.opening` is set; signature at the end via `getSignature(words, coupleNames)` (intro line + hosts, falling back to the couple's names). Show the signature in the closing section, or on its own when the closing message is off but `words.hosts` or `words.hostIntro` is set. Use `whitespace-pre-line` for these texts (they can be multi-line). |
| Guest name | On the cover, as "Kepada Yth." + `guest.displayName` when `guest` is present. Never put a guest name in page metadata. |
| Use the shared helpers | `getCoupleNames`, `getMainEvent`, `getEventStart`, `formatEventDate`, `formatEventTime` (`src/features/content/*`). Never re-implement date or name formatting. |

### 2.2 Cover and opening behaviour
Use the shared hook — do not re-implement it:

```tsx
const { cover, audioRef, mainRef, mainInert, openInvitation, finishOpening } =
  useInvitationCover(music)                 // src/themes/shared/use-invitation-cover.ts
```

- The cover element is `fixed inset-0 z-50` with **`data-cover`**, is scrollable (`overflow-y-auto`, short screens and in-app browsers), and contains a real `<button>` "Buka Undangan" calling `openInvitation`.
- The theme root has the theme class (`theme-<id>`) and, while the cover is shown, `h-svh overflow-hidden`; include `<noscript><style>{noScriptStyle('theme-<id>')}</style></noscript>` so the invitation is readable without JavaScript.
- `<main ref={mainRef} tabIndex={-1} inert={mainInert}>`: unreachable behind the cover, focused after it opens.
- The cover's exit animation must call `finishOpening` when it ends (`onTransitionEnd` on the cover's own `opacity`, as in both themes). The hook adds a 1 s fallback, a second tap skips, and reduced motion opens instantly.
- Music: `<MusicPlayer src audioRef showControl={cover === 'gone'} />` **before** `<main>`. Never autoplay; it starts from the open tap.
- One `<h1>`: on the cover (couple names), plus an `sr-only` `<h1>` in `<main>` for after the cover is gone. Decorative "&" is `aria-hidden` with an `sr-only` " dan ".

### 2.3 Colours: the 7 tokens
Each theme defines exactly these in its own CSS file, **scoped to `.theme-<id>`** (never `:root`, brand rule):

| Token | Used for | Contrast rule (WCAG AA) |
|---|---|---|
| `--theme-bg` | page and cover background | — |
| `--theme-surface` | cards, inputs, panels | — |
| `--theme-fg` | body text, focus rings | ≥ 4.5:1 on bg **and** surface |
| `--theme-muted` | secondary text, **control edges** (inputs, radio cards) | ≥ 4.5:1 on bg and surface (≥ 3:1 is the floor for edges) |
| `--theme-accent` | buttons, highlights | ≥ 3:1 on bg; text in accent ≥ 4.5:1 |
| `--theme-on-accent` | text on accent buttons | ≥ 4.5:1 on accent |
| `--theme-line` | **decorative** lines and card rings only | no requirement — never the only edge of a control |

Shared parts (`Countdown`, `Gallery`, `GiftCard`, `MusicPlayer`) and the app's RSVP and wishes forms read these tokens, so a correct token set makes them fit automatically. Write the measured ratios in a comment at the top of the CSS file. Import the CSS in `src/styles.css` next to the other themes.

**Dark themes** also need, inside `.theme-<id>`: `color-scheme: dark;` (native scrollbars, autofill, number spinners). Focus rings use `focus-visible:ring-(--theme-fg)` with `ring-offset-(--theme-bg)` — Tailwind's default offset colour is white.

### 2.4 Typography
- At most **two font families** per theme (brand rule). Platform fonts available: Plus Jakarta Sans (`font-sans`) and Outfit (`font-display`); the system serif stack (`font-serif`) needs nothing extra. **A new web font is a new dependency: ask Yato first.**
- Shared parts use the `font-display` utility. Tailwind inlines that font stack, so a CSS variable cannot change it: to restyle them, add a scoped, unlayered rule in the theme CSS, e.g. `.theme-elegant .font-display { font-family: var(--font-serif); }`.
- Text must survive long Indonesian names: `break-words`, `text-balance` on headings, `text-pretty` on paragraphs.

### 2.5 Images and performance (LCP ≤ 2.5 s on a mid-range Android)
- Every `<img>` has `width`, `height` (from `ResolvedMedia`) and an aspect ratio class: no layout shift.
- Only the **cover photo** is `fetchPriority="high"` and not lazy; all other photos `loading="lazy" decoding="async"`.
- The cover's names and photo render on the server: never hide them behind `opacity: 0` until JavaScript runs.
- No new runtime dependencies, no animation libraries (CSS and the Web Animations API are enough).
- Ornaments: inline SVG or CSS (borders, gradients), small; no large background images. Raster assets must be licensed and optimised (WebP/AVIF).

### 2.6 Motion (follow `.agents/skills/motion/SKILL.md`, mode B)
- Cover open: one sequence, 600–1200 ms, skippable, never gating content.
- Scroll reveals: `IntersectionObserver` or CSS scroll-driven animation, `transform`/`opacity` only, once per element, stagger ≤ 200 ms total, content readable if the observer never fires.
- `prefers-reduced-motion: reduce`: no movement (`motion-reduce:` variants), the cover opens instantly (the hook does this), sections appear without motion.
- Every `useEffect` says which browser system it syncs with (AGENTS.md §10).

### 2.7 Accessibility and copy
- Touch targets ≥ 44 px (buttons `h-11`/`h-12`). Visible focus everywhere.
- Section headings are `<h2>` (event and story titles `<h3>`), in order.
- **All visible text is Indonesian**, including `aria-label` and `sr-only` text. Respectful, natural wording; religious wording only where the customer chose it (it lives in `content.words`, not in the theme).
- Section titles are part of the theme's voice (e.g. "Waktu & tempat" vs. "Rangkaian Acara"); keep them short and clear.

---

## 3. What is free to design

Everything not fixed above: layout and order of the visual blocks (within the rules of 2.1), cover composition, photo shapes and frames, ornaments and dividers, section title wording, spacing, the exit animation of the cover, scroll reveals, hover and press states, how the countdown, events, story and gallery are framed. Wrap shared parts in your own frames rather than forking them; if a shared part truly needs another variant, change it in `shared/` for every theme (and check the other themes still look right).

---

## 4. Adding a theme — steps

1. `src/themes/<id>/` with `<id>.css` (tokens + scoped rules), `<id>-theme.tsx` (component), `index.ts` (`ThemeDefinition`: `id`, `name`, `description` in Indonesian, `supportedSections`, `Component`).
2. **`id` is permanent** (stored on invitations): lowercase, never renamed.
3. Import the CSS in `src/styles.css`.
4. **Append** to `themeRegistry` in `src/themes/registry.ts` (append-only; never remove or reorder ids in use).
5. Check it at `/themes/<id>` (full demo with sample content), the phone mockups on `/` and `/themes`, the editor preview (`/preview`), and a real personal link.
6. `bun run test`: `themes-render.test.ts` renders every registered theme on the server and checks the guest name, the opening and the signature automatically. `themes.test.ts` checks unique ids.
7. Run the review checklist (section 6) and the usual skills (code-review, ui-audit, motion).

---

## 5. Design handoff — what to collect from the designer

| Item | Format |
|---|---|
| Palette | Values for the **7 tokens** (section 2.3), light or dark, with contrast checked |
| Typography | Max 2 families; heading/body sizes at 360 px and desktop; whether a new web font is needed (approval) |
| Screens at **360 px wide** | Cover (with and without photo, with a long guest name), opening text, couple (with and without photos), events (1 and 3), countdown, love story, gallery, gift, RSVP and wishes frames, closing + signature (couple names and two-line hosts) |
| Desktop | At least the cover and one content section (themes are centred columns) |
| Motion | Cover open sequence (duration, easing), scroll reveals; what happens with reduced motion |
| Ornaments | SVG (or a description we can build in CSS); licence for any purchased asset |
| Name and description | Indonesian, for the editor, admin and catalog |
| Supported sections | Which optional sections the design covers |

---

## 6. Review checklist before merge

- [ ] Only reads `ThemeProps`; no fetching, no imports from `src/server`, services or `*.fn.ts`.
- [ ] All required parts render; optional sections follow `enabled`; `supportedSections` honest.
- [ ] `words` optional: works without it; opening, signature and the "closing off" case.
- [ ] Guest name on the cover only; not in metadata.
- [ ] Shared cover hook, `data-cover`, `<noscript>` style, `inert` main, music before main.
- [ ] 7 tokens scoped to `.theme-<id>`, ratios in the CSS comment; dark: `color-scheme: dark` and ring offsets.
- [ ] Max 2 font families; no new dependency without approval.
- [ ] Images sized; only the cover photo high priority.
- [ ] Reduced motion respected; animations within the motion budgets.
- [ ] 44 px targets, visible focus, heading order, Indonesian text only.
- [ ] Checked at 360×640, 360×560 / landscape (short screens, in-app browsers), and desktop.
- [ ] `bun run lint`, `typecheck`, `test`, `build` green.
