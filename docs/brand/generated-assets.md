# Generated brand assets (M12)

`public/og-brand.png` (1200×630), `public/favicon.svg`, `public/favicon-32.png` and `public/apple-touch-icon.png` (180×180) were made from the master logo (`docs/brand/logos/temukala-horizontal-brand.svg`, all vector paths) and the brand colours, until a designer supplies final versions (BRAND_GUIDELINES §08). Replace the files in `public/` with the designer's versions at any time; the page metadata only references the paths.

How they were made (macOS, no extra dependencies):
- **OG image:** an SVG with Off-White `#F4F3EF`, the horizontal logo, the headline "Setiap temu, punya cerita." and "Undangan pernikahan digital" in Outfit (the self-hosted `@fontsource-variable/outfit` WOFF2 embedded as `@font-face`), and the two Meeting Shapes enlarged and cropped at the right edge. Rendered with `qlmanage -t -s 1200` on a 1200×1200 canvas (content centred), then `sips --cropToHeightWidth 630 1200`.
- **Icons:** the logo symbol (two shapes, Slate Blue `#30496A` and Warm Neutral `#C8BDAA`) as `favicon.svg`; PNGs rendered at 1200 px with `qlmanage` and resized with `sips -z` (the apple-touch icon on an Off-White square).
