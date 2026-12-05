---
name: motion
description: Designs and reviews UI motion in two modes — functional micro-interactions for the dashboard/admin (≤350 ms, feedback over decoration) and product-level motion for public invitation themes (cover open, scroll reveal) — always with prefers-reduced-motion and LCP in mind. Use when adding or reviewing transitions, hover/press states, dialogs, toasts, list animations, or theme animations.
---

# Motion

Every animation must clarify a change, confirm an action, or (in themes) deliver the experience — without delaying the user, hurting LCP, or ignoring reduced-motion preferences.

Read `references/easing-and-patterns.md` for CSS tokens, enter/exit transitions, capped staggers, and the reduced-motion fallback.

Adapted from indrazm/personal-skills@f77783b `micro-animation` (MIT); see `../LICENSE-THIRD-PARTY.md`.

## Mode A — Dashboard & Admin (functional)

Motion is feedback, not decoration.

- **Durations:** micro-feedback (press, hover, toggle) 100–150 ms; small surfaces (tooltip, dropdown, toast) 150–220 ms; large surfaces (dialog, drawer) 220–350 ms. **Nothing over 350 ms.**
- **Easing by direction:** enter `ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`); exit `ease-in` (`cubic-bezier(0.4, 0, 1, 1)`), 20–30 % faster than the enter; on-screen change `ease-in-out` (`cubic-bezier(0.4, 0, 0.2, 1)`). `linear` only for spinners and progress fills.
- Prefer shadcn/Radix built-in transitions (`tw-animate-css` classes) over custom animation.
- No decorative entrance animations on page load, no stagger on data tables, no motion that blocks input.

## Mode B — Public Invitation Themes (product)

Motion is part of what the customer chooses: cover/envelope open, section scroll reveal, gentle parallax on photos, music-toggle feedback.

- **LCP first:** the cover's main text and image must render without waiting for JavaScript or an animation. Animate them in from a visible state (or start after first paint); never ship a hero that is `opacity: 0` until JS hydrates.
- **Scroll reveal:** use `IntersectionObserver` (or CSS scroll-driven animations where supported), animate `transform`/`opacity` once per element, cap stagger delays (≤ 200 ms total), and keep content readable/selectable if the observer never fires.
- **Cover open:** one orchestrated sequence, typically 600–1200 ms, skippable by tap, and never gating access to RSVP or event details.
- **Budget:** test on a mid-range Android phone (or 4× CPU throttling); dropped frames are worse than no animation. No animation libraries without approval — CSS and the Web Animations API cover these cases.

## Always (both modes)

- Animate only composite properties: `transform`, `opacity` (and `filter` sparingly). Never animate `width`, `height`, `top`, `left`, `margin`, `padding`.
- **Respect `prefers-reduced-motion: reduce`:** disable translation/scale/parallax and auto-playing sequences; fall back to instant changes or short opacity fades. In themes, the cover opens immediately and sections appear without movement.
- Keep interactions interruptible (CSS transitions or WAAPI) so rapid toggles reverse smoothly.
- Animate the container first, offset children by 25–50 ms; dismiss groups together.

## Red Flags

- Dashboard transitions over 350 ms or decorative motion on utility screens
- Hero/cover content hidden until an animation or hydration completes (LCP regression)
- `ease-in` on entering elements; `linear` on spatial movement
- Uncapped list staggers; scroll reveal that re-triggers on every scroll
- Missing reduced-motion handling
- Adding an animation library without approval
