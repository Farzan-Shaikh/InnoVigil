# InnoVigil brand identity: redesign concept

**Status: concept, pending client approval.** The original supplied logo is preserved unmodified at `references/logo.jpeg` and `public/brand/original/innovigil-original-logo.jpeg`. Setting `brandConfig.useRedesign = false` in `src/brand/config.js` reverts every `<Logo>` placement to the original, including the compact `monogram` variant, so the original and the redesigned marks never appear on the same page.

## Concept

The original logo combines a blue shield with a gold border, a CCTV camera on the shield's top-right corner, gold "IV" initials, an orbit swoosh and a navy "InnoVigil" wordmark. The redesign keeps the three ideas that make it InnoVigil and drops the rendering effects (gloss, gradients, bevels, swoosh) that date it and clash with the site's charcoal, red and editorial type.

| Retained    | How it appears now                                                                                                                    | Why                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Shield      | A geometric shield drawn as one band of constant thickness, with a flat top, straight sides and curved shoulders running into a point | Protection is the business. The shield is also the part of the original that people remember.                        |
| IV initials | A bold geometric I and a flat-footed V that share one cap height. The V's vertex points toward the shield tip                         | Keeps continuity with the original monogram and reads at 24 px                                                       |
| Camera      | The band is open at the top-right corner. A solid circular lens sits in the gap, where the camera was mounted on the original         | Gives the mark a "recording" indicator in signal red (#E50920) and links it to surveillance without drawing a camera |
| Wordmark    | "INNOVIGIL" in custom uppercase letterforms                                                                                           | Matches the site's uppercase Archivo display type                                                                    |

Dropped: the gold border and glow, the gloss, the swoosh, the two-tone blue wordmark and the "PRIVATE LIMITED" line. The legal name still appears in text wherever it is legally required.

## Construction

Source of truth: `src/brand/emblem.js`. The paths are computed from the named constants in `EMBLEM_CONSTRUCTION` and `WORDMARK_CONSTRUCTION`, so changing a number changes every output. Run `npm run brand` to regenerate the static files.

### Emblem (viewBox 100.6 × 112.6)

- **Shield:** 100 wide × 112 tall. The extra 0.6 in the viewBox is the lens overshoot.
- **Band:** 11 units thick everywhere, which is 11% of the shield width. The inner contour is a true offset of the outer contour (concentric arcs and parallel lines), so the thickness stays exact on the curves too. All joins are mitred. The outer tip is a sharp point; the inner tip sits at y = 98.8.
- **Silhouette:**
  - The straight sides run for about half the height, to y = 57.
  - The shoulders are arcs of radius 36 (inner radius 25) that sweep 53°.
  - Straight runs then meet at the tip, giving an interior tip angle of 106°.
- **Lens:**
  - Radius 9, so the diameter is 1.64 × the band.
  - The centre (91.6, 9) lies on the corner diagonal.
  - The lens overshoots the shield's top and right edges by 0.6, the same optical correction as a round letter's overshoot, so it reads as flush.
  - The band ends are cut on a circle concentric with the lens (radius 14). This leaves an even clearance ring of 5 units (0.45 × band) around the lens.
- **IV:**
  - Shared cap height 39, tops at y = 27.1.
  - I stem 11 (equal to the band).
  - V: 39 wide, arms 12 measured horizontally (about 11.2 measured perpendicular to the arm), flat foot 9.5. I–V gap 5.
  - The pair is shifted 1 unit left to balance the lens's weight at the top-right.
  - Clearance to the band: 10.5 on the left, 12.5 on the right, 15.5 on top.
- **Small-size master** (`EMBLEM_SMALL_OVERRIDES`, favicon only): band 13, I 13.5, V arm 15, cap 41, lens radius 11, gap 6. It uses the same construction with heavier features, so they survive pixel rounding at 16 px.

### Wordmark (viewBox 729.5 × 104, cap height = 100 grid units)

- **Strokes:** vertical stems 18, which matches Archivo at weight 560 (measured at 17.9). N stems 17 and N diagonal 24 measured horizontally. Horizontal strokes 15.5. Bowl sides 18.5. Round letters overshoot by 2 at the top and bottom.
- **Widths:** I 18, N 92, O 110, V 102, G 106, L 72. These are about 4–8% wider than Archivo at width 100, which gives the wide industrial proportion.
- **Bowls:** cubic superellipses with handle ratio 0.64 outside and 0.70 inside (an ellipse is 0.552). They are a little squarer than Archivo.
- **G:** horizontal terminal cut at y = 30, bar top at 48, bar from x = 52, and a straight vertical stem under the bar.
- **V:** the same flat-footed chevron construction as the emblem V.
- **Spacing:** side bearings are 8 next to straight sides, 4.5 next to round sides and 0 for V. That is tighter than the text face, but the gaps look even.
- Every glyph is one closed filled path. The O has a counter wound in the opposite direction. There are no fonts or `<text>` elements.

### Lockup (`src/brand/lockup.js`)

- The emblem height is 1.9 × the wordmark cap height (190 units), and the emblem width is 169.75.
- The gap between emblem and wordmark is 0.45 × the emblem width (76.4).
- The wordmark's cap height is centred on the IV letters, not on the shield's bounding box, because the tip has little visual weight.
- With the band scaled into the lockup (11 × 1.687 = 18.6), the band, the IV strokes and the wordmark stems are all about 18 units. The whole lockup uses one stroke weight.
- **Descriptor (optional):**
  - "TECHNOLOGIES" in IBM Plex Mono 500, rendered as live text by `<Logo descriptor>` using `var(--font-mono)`.
  - Cap height 0.22 × the wordmark cap, tracking 0.42 em, placed 0.38 cap below the baseline.
  - With the descriptor, the two-line block is top-aligned to the shield's flat top.

## Colour

| Name       | Hex       | Use in the mark                                                                       |
| ---------- | --------- | ------------------------------------------------------------------------------------- |
| Paper      | `#F5F5F2` | Shield, IV and wordmark on dark surfaces                                              |
| Ink        | `#111210` | Shield, IV and wordmark on light surfaces                                             |
| Charcoal   | `#232421` | Favicon and app-icon tile, OG background                                              |
| Signal red | `#E50920` | Lens only (the "recording" indicator)                                                 |
| Gold       | `#CBA44D` | Lens only, for rare ceremonial uses (`tone="gold"`). Never the shield or the wordmark |

The red is reserved for the lens. Do not set the shield, the letters or the wordmark in red.

## Minimum sizes and clear space

- **Emblem:** 16 px tall on screen. Below 24 px, use the favicon master where possible. 5 mm in print.
- **Lockup without descriptor:** 24 px tall on screen (wordmark cap ≈ 12.6 px). 8 mm tall in print.
- **Lockup with descriptor:** 64 px tall on screen. Below that, drop the descriptor.
- **Clear space:**
  - Lockup: X on all sides, where X is the wordmark cap height (0.53 × emblem height).
  - Emblem alone: 0.5 × the emblem width on all sides.

## Do

- Use the supplied files or the `<Logo>` and `<Emblem>` components. Size them by CSS height only (`className="h-8 w-auto"`).
- Use paper on charcoal or ink, and ink on paper. Use mono variants where red cannot be printed (for example engraving, embossing or one-colour print).
- Keep the lens circular, red and in its corner.

## Don't

- Recolour the shield, add gradients, bevels, glows, outlines or drop shadows, or bring back the swoosh.
- Close the band, move the lens, change its size, or add a camera drawing.
- Stretch, rotate, outline or re-space the wordmark, or retype it in a font.
- Place the mark on busy imagery without a solid charcoal or paper field behind it.
- Combine the redesigned mark with the original logo in one layout.

## Files

| Path                                            | Contents                                                                                                                                                                                |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/brand/emblem.js`                           | Geometry source: `EMBLEM_VIEWBOX`, `emblemParts { shield, letterI, letterV, lens }`, `emblemLensPath`, `WORDMARK_VIEWBOX`, `wordmarkPaths`, the small master and construction constants |
| `src/brand/geometry.js`                         | Arc-to-cubic, cubic split and path serialisation helpers                                                                                                                                |
| `src/brand/lockup.js`                           | Lockup layout shared by `<Logo>` and the build script                                                                                                                                   |
| `src/brand/svg.js`                              | String builders for the static SVG and raster files                                                                                                                                     |
| `src/brand/palette.js`                          | Logo colours (mirrors `tokens.css`)                                                                                                                                                     |
| `src/brand/config.js`                           | `brandConfig` approval switch                                                                                                                                                           |
| `src/components/brand/Emblem.jsx`               | `<Emblem tone="signal" \| "mono" \| "gold" title?>`                                                                                                                                     |
| `src/components/brand/Logo.jsx`                 | `<Logo variant="flat" \| "mono-light" \| "mono-dark" \| "monogram" \| "original" descriptor?>`                                                                                          |
| `scripts/build-brand.mjs`                       | `npm run brand`: writes every file below                                                                                                                                                |
| `public/brand/innovigil-logo-flat.svg`          | Paper + red lens, for dark backgrounds                                                                                                                                                  |
| `public/brand/innovigil-logo-flat-on-light.svg` | Ink + red lens, for light backgrounds                                                                                                                                                   |
| `public/brand/innovigil-logo-mono-light.svg`    | All paper                                                                                                                                                                               |
| `public/brand/innovigil-logo-mono-dark.svg`     | All ink                                                                                                                                                                                 |
| `public/brand/innovigil-monogram.svg`           | Emblem, paper + red lens (dark backgrounds)                                                                                                                                             |
| `public/brand/innovigil-monogram-mono.svg`      | Emblem, all ink (light backgrounds, one-colour)                                                                                                                                         |
| `public/favicon.svg`                            | Small master, paper + red on a charcoal rounded tile (radius 18%)                                                                                                                       |
| `public/apple-touch-icon.png`                   | 180 px, full-bleed charcoal (iOS applies its own mask)                                                                                                                                  |
| `public/icon-192.png`, `public/icon-512.png`    | Full-bleed charcoal, emblem inside the maskable safe zone, so they can be declared `"purpose": "any maskable"`                                                                          |
| `public/brand/og-image.png`                     | 1200 × 630, charcoal, centred lockup, "INNOVATION MEETS VIGILANCE" tagline                                                                                                              |

Suggested head tags (`index.html` is owned by the frontend agent):

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:image" content="/brand/og-image.png" />
```

## three.js extrusion

The shape paths use only absolute `M`, `L`, `C` and `Z` commands. Every subpath is closed and none self-intersect. Outer contours wind clockwise on screen and the O counter winds anticlockwise. Coordinates are y-down, so flip y (or scale the extruded group by `(1, -1, 1)`) and centre on `EMBLEM_VIEWBOX`.

The shield is a single contour with no holes, because the band is open. Parse it with `SVGLoader` (`new SVGLoader().parse('<svg><path d="…"/></svg>')` and then `SVGLoader.createShapes(path)`), or feed it to `ShapePath` directly. For the lens, use `emblemParts.lens { cx, cy, r }` (for example `CylinderGeometry` or `Shape.absarc`), or `emblemLensPath` (two `A` arcs). Vitest (`src/brand/emblem.test.js`) checks the path commands, closure, winding and bounds.

## Approval

- `approved: false`. This is a concept for client review.
- The original files are untouched, and the switch in `src/brand/config.js` reverts the site in one line.
- On approval, set `approved: true` and keep `useRedesign: true`.

## Cinematic 3D emblem

`src/three/Emblem3D.jsx` extrudes the same `emblemParts` paths used by the SVG logo. It follows the colour rules above:

- **Shield band:** brushed titanium (metallic `#B9BCC0`, anisotropic, light clearcoat), 9 units deep with a 1.6-unit bevel.
- **IV:** satin paper-white, standing 1.5 units proud of the shield.
- **Lens:** red glass with a slow emissive pulse. It is the only red element.
- **No gold and no orbit ring:** an earlier prototype added a gold ring, which conflicted with the "do not bring back the swoosh" rule and was removed.
- **Lighting:** the shared studio environment plus a cool rim light behind the upper right, so the silhouette reads on charcoal.
- **Use:** only for brand moments: the startup sequence (when WebGL is ready within 0.88 s) and the About hero. Navigation always uses the flat `<Logo>`; without WebGL the flat emblem is shown instead.
