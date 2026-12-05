---
name: ui-audit
description: Audits components, pages, PR diffs, and screenshots for visual signals that make a UI look cheap, generic, or unpolished (layout, micro-consistency, typography, color restraint, edge-case states) and returns prioritized, concrete Tailwind/CSS fixes. Use when asked to audit or polish UI, when a screen "works but looks generic", or before shipping a dashboard, admin, or invitation theme screen.
---

# UI Audit

Diagnose concrete visual and structural flaws and prescribe exact, high-leverage Tailwind/CSS fixes instead of vague design commentary.

Read `references/cheap-ui-signals.md` before auditing so every finding maps to a concrete signal and fix.

Adapted from indrazm/personal-skills@f77783b `cheap-ui-audit` (MIT); see `../LICENSE-THIRD-PARTY.md`.

## Temukala Context

- **Dashboard & admin:** shadcn/ui components from `src/shared/ui` and semantic tokens from `src/styles.css` (`bg-background`, `text-muted-foreground`, `border-border`, `bg-primary`). Calm, dense-enough, task-focused.
- **Public invitation themes (`src/themes/`):** expressive by design (typography, imagery, ornament are the product), but still audit edge states, readability on small phones, contrast, and layout shift. Do not force dashboard minimalism onto a theme; do flag decoration that hurts legibility or LCP.
- Mobile first: most guests open invitations on phones (often from WhatsApp in-app browsers).

## Workflow

1. **Inspect the real surface:** read the code (and screenshots/DOM if provided). Identify the primary action, hierarchy, and tokens in use.
2. **Audit five dimensions** using the catalog:
   - **Layout discipline:** no card-in-card, consistent spacing rhythm, aligned baselines, bounded widths.
   - **Micro-consistency:** equal control heights, concentric radii (`outer = inner + padding`), hairline borders, one icon size/stroke, **one primary action per region**.
   - **Typography:** clear scale and weight contrast, `tabular-nums` on counts/dates/RSVP numbers, line-height and measure, no all-caps noise.
   - **Color restraint:** semantic tokens only (no raw `gray-500`/`blue-600` in dashboard code), one accent doing real work, opaque badges without borders, no gratuitous gradients/glows.
   - **Edge-case states:** long names (`min-w-0`, `truncate`, `break-words`), empty guest lists, zero-CLS skeletons, error + Retry, disabled styling, `focus-visible` rings, 360 px width.
3. **Prioritize by visual leverage:** top 5–10 findings, structural first.
4. **For each finding:** signal & impact · location · exact fix (classes or a small diff).
5. **Apply only when asked to fix**, without breaking layout contracts or accessibility.

## Red Flags

- Vague advice ("improve hierarchy") without exact classes or values
- Suggesting gradients, glassmorphism, glow, or extra shadows to look "premium" in the dashboard
- Card soup; multiple competing primary buttons
- Auditing only the happy path (no long names, empty states, narrow screens)
- Trading away contrast, hit-target size (≥ 44 px on touch), or focus visibility for minimalism
