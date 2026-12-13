# InnoVigil brand identity: recreated original logo

**Status: pending client approval.** The website uses a vector recreation of the client's own logo (navy, gold and white). The supplied original is preserved byte for byte at `references/logo.jpeg` and `public/brand/original/innovigil-original-logo.jpeg` (a test checks the hashes match). One setting in `src/brand/config.js` switches every placement back to the original raster (see [Source switch](#source-switch)).

The Phase-1 minimal IV concept was rejected by the client and is retired. Its files (including the old geometry modules `src/brand/emblem.js` and `geometry.js`, deleted in Phase 2) remain in git tag `phase-1-complete`.

The 3D crest on the WebGL stage (startup sequence, About hero) is built from the same `crestParts` path data: `src/three/crestGeometry.js` extrudes each part into a shallow enamel-and-metal relief in `CREST_LAYERS` order, and `src/three/Emblem3D.jsx` renders it. Seen straight on, its silhouette is the flat logo's.

## What was recreated, and how

The original (`references/logo.jpeg`, 1280 × 640 JPEG) is a raster illustration on white. It was redrawn as clean, scalable, transparent vector artwork that keeps its composition, proportions and colours. **All brand geometry uses the original's pixel grid: 1 unit = 1 px of the 1280 × 640 artwork.** That makes it possible to overlay the recreation on the original at the same scale. The primary lockup reproduces the original layout exactly.

### Wordmark and subtitle: real font outlines

- **Font.** The letters are Montserrat. "InnoVigil" is set in Montserrat **Bold** and "TECHNOLOGIES PRIVATE LIMITED" in Montserrat **SemiBold**, both version 9.000 from the [Montserrat project](https://github.com/JulietaUla/Montserrat). The static TTFs and the licence are stored in `assets/fonts/montserrat/`; ExtraBold, Black and Medium are kept there for reference.
- **Licence.** Montserrat is under the SIL Open Font License 1.1 (`assets/fonts/montserrat/OFL.txt`). The OFL covers the font software. Artwork made from its outlines, such as a logo, is not a font and may be used commercially without restriction. The font files are not shipped to browsers.
- **Weight.** The weight was chosen by overlay, measuring intersection over union (IoU) against the original's ink:
  - For the wordmark, Bold scored 0.83, ExtraBold 0.82, SemiBold 0.74 and Black 0.72.
  - At 50 % luminance, the original's lowercase stems are 29 px. Bold's are 27.6 px and ExtraBold's are 33.7 px.
  - For the subtitle, SemiBold scored 0.81, Bold 0.75 and Medium 0.74.
- **Outline extraction.** A small, dependency-free TrueType reader (`scripts/lib/ttf.mjs`) reads `head`, `maxp`, `cmap` (format 4), `hhea`, `hmtx`, `loca`, `glyf` (simple and composite glyphs), `OS/2`, `name` and GPOS pair kerning. It converts the quadratic contours exactly to cubic M/L/C/Z paths. `npm run brand` writes the positioned outlines once, into `src/brand/generated/wordmark.js`, so the site never parses a font. A test fails if that file is out of date.
- **Size and spacing.** These were fitted to the original (`scripts/lib/wordmark.mjs`):
  - The cap height is 124 units and the baseline is at y 377.5.
  - Tracking is −49 units, on top of Montserrat's own kerning.
  - The pair adjustments are In −20, nn −45, no −10, oV −10, Vi +40, ig +10 and il +30 (font units). They put every glyph centre on the original's glyph centre, which keeps the original's tight "Inno" and slightly open "Vigil".
- **The final l.** As in the original, the stem is cut on a rising diagonal (slope 0.52). A gold parallelogram accent sits above it with a 30-unit gap (font units). Its top-left corner is at Montserrat's ascender height. Montserrat's l is a plain rectangle, so the cut is exact.
- **Subtitle.**
  - The cap height is 21 units and the tracking is uniform (92.9 font units), to the original's 600-unit line length.
  - The line is centred under the wordmark. The original sits 5 px left of centre.
  - Gold rules, 4 units thick, run on both sides on the cap-height centre line. They stop 11 units from the text and end flush with the wordmark's edges.

### Crest: hand-built vector geometry

The crest was traced against the original by measurement and overlay. It is clean geometry, not an auto-trace. The edges were measured with sharp at 50 % luminance transitions (`.research/brand2/spans.mjs`, `profile.mjs`). The curves were then built from a small set of named constants in `src/brand/crest.js` (`CREST_CONSTRUCTION`):

- **Shield.**
  - It is symmetric about x 254. The peak is at y 118.5, the top corners at (80, 185) and (428, 185), and the tip at y 508.
  - The top edges are concave parabolas: the slope is 0.52 at the peak and 0.24 at the corner.
  - The sides bow out slightly and run into the tip at 27°. The side cubic was least-squares fitted to the original's half-widths (rms error 0.5 px).
  - The gold border is a true inward offset of 16 units with mitred corners. The inner panel is split on the axis into two facets.
- **Monogram.**
  - The I is 40.5 wide. Its top is cut at slope 0.37, parallel to the flag.
  - The V has arms of slope 0.5 (dx/dy), 41 wide measured horizontally, with a flat foot 36.4 wide. Its cap line is y 276.3 and the shared baseline is y 394.3.
  - The gold flag above the I belongs to the V's outline. It has a horizontal top at y 235.3, a concave beak ending in a sharp point at x 147, a radius-10 fillet into the V's left arm, and a 6-unit gap above the I.
- **Camera.** It is built in a frame tilted 13° down to the right:
  - a hood (sun shield) whose lower edge drops toward the lens;
  - a wedge-shaped body;
  - a rounded-square lens ring, with a dark lens, a lighter iris ring and a white glint;
  - an L-shaped bracket and a wall plate.
    Seams of 1.5 to 2 units between the parts show the shield colour, as the dark lines do in the original. They also keep the parts apart in one-colour versions.
- **Orbital ring.** Its edges are smooth curves through hand-placed nodes on the original's edges (centripetal Catmull-Rom, converted to cubics):
  - The gold front band runs from a tail on the shield's left outline, round the far left and across the lower shield, to a sharp tip at the right.
  - A navy edge runs along its outer left.
  - A blue back face sits on the right. Both of its tips end inside the shield outline, so it reads as passing behind the shield.
  - A thin gap (`orbitGap`) between the ring and the shield is knocked out of the shield. On white this is the white line in the original. On navy it shows navy.

**Overlay iterations.** The `.research/brand2/` scripts render each round:

- `overlay.mjs`: the crest at 50 % opacity and as a difference blend over the original;
- `overlay-lockup.mjs`: the same for the lockup;
- `contact.mjs`: a contact sheet at 16 to 400 px on navy and off-white, with the original beside it.

The final sheets are `overlay-crest-final.png`, `outline-crest-final.png`, `overlay-lockup-final.png`, `outline-word-final.png`, `contact-final.png`, `contact-zoom-final.png` and `favicon-zoom-final.png`.

### Deliberate differences from the original

- The shield is exactly symmetric. In the original, the peak and tip sit 4 px right of the sides' centre line.
- The i dots keep Montserrat's position. The original's dots sit about 5 px lower and closer to the stems.
- The subtitle uses uniform tracking. The original's word spacing is irregular.
- The rendering effects of the original (gloss, glow, bevel highlights, specular streaks) are replaced by flat shapes with subtle two- or three-stop gradients. Gradients are used only on metal (gold, silver, camera) and on the two facets.
- The ring's blue back face ends at the shield outline. The original continues it faintly over the lower right of the border.
- The camera is simplified to clean parts. The original is a photographic-style illustration.

## Parts, colours and paint order

The crest viewBox is `0 0 410 392`. `CREST_ORIGIN` (35, 117) is its position on the original artwork. Paths are closed, use absolute M/L/C/Z only and are y-down. Solids wind clockwise on screen; holes wind anticlockwise. None self-intersects (tested). `CREST_LAYERS` lists the order and colour roles; the colours are in `src/brand/palette.js`.

| z   | Part                                                          | Role        | Full colour (gradient stops)                                  | Flat      |
| --- | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------- | --------- |
| 0   | `orbitBack`                                                   | ringBlue    | `#0B47AE`                                                     | `#0B47AE` |
| 1   | `shieldBorder` (= `shieldOuter` with `shieldInner` as a hole) | gold        | `#F6D985` → `#DCA43A` → `#AD7213`                             | `#D4A437` |
| 2   | `facetLeft`                                                   | facetLeft   | `#0B378A` → `#05195A` → `#03134A`                             | `#06246A` |
| 2   | `facetRight`                                                  | facetRight  | `#06215F` → `#0A2F7E` → `#0A64D6`                             | `#0A4FB4` |
| 3   | `letterI`                                                     | silver      | `#FBFBFA` → `#DCDEE1` → `#B3B8BF`                             | `#E6E8EB` |
| 3   | `letterV` (includes the flag; there is no separate `ivFlag`)  | gold        | as the border                                                 | `#D4A437` |
| 3   | `cameraMount`, `cameraArm`                                    | cameraShade | `#DCDEE1` → `#B3B8BF`                                         | `#BCC1C8` |
| 4   | `cameraBody`                                                  | cameraBody  | `#F4F5F7` → `#DCDEE1` → `#B3B8BF`                             | `#C9CDD3` |
| 5   | `cameraHood`                                                  | cameraHood  | `#FFFFFF` → `#F1F2F4` → `#C8CDD4`                             | `#F2F3F5` |
| 6   | `cameraLensRing`                                              | cameraHood  | as the hood                                                   | `#F2F3F5` |
| 7   | `cameraLens`                                                  | lens        | `#0B121B`                                                     | `#0B121B` |
| 8   | `cameraIris` (ring with the pupil as a hole)                  | iris        | `#34495F`                                                     | `#34495F` |
| 9   | `cameraGlint`                                                 | glint       | `#FFFFFF`                                                     | `#FFFFFF` |
| 10  | `orbitEdge`                                                   | ringNavy    | `#0A1A52`                                                     | `#0A1A52` |
| 10  | `orbitFront`                                                  | ringGold    | `#AD7213` → `#DCA43A` → `#F6D985` (lower left to upper right) | `#D4A437` |
| –   | `orbitGap`                                                    | not painted | knocked out of z 1–2                                          | –         |

How the parts are painted in SVG:

- **No hairline seams.** The SVG paints `shieldOuter` in gold, then `shieldInner` in the left-facet paint, then `facetRight` on top, so shared edges never show a hairline seam. `shieldBorder`, `facetLeft` and `facetRight` are separate shapes for extrusion.
- **Small master.** `crestPartsSmall` is used at 32 px and below. It has a 26-unit border, a heavier I and V with wider gaps, and a camera without bracket or plate. The ring is a single wider gold crescent, so the small master omits `cameraMount`, `cameraArm`, `cameraIris`, `orbitEdge` and `orbitBack`.
- **Wordmark colours on light.** "Inno" and the subtitle are `#03113E` (sampled `#010F3C` to `#021041`), "Vigil" is `#0B57B8` (a flat equivalent of the original's `#0164C5` to `#011D66` gradient, 6.4 : 1 on paper), and the l accent, rules and divider are gold-500 `#D4A437`.
- **Wordmark colours on dark.** "Inno" is `#F7F8FC`, "Vigil" is `#5AA2EA` (6.8 : 1 on navy-950), the subtitle is slate-300 `#A7B4C7` and the gold stays gold.
- **One-colour versions.** These are `#F7F8FC` (mono-light) or `#101B2E` (mono-dark). The shield panel is left open and the structure comes from the border, the seams and the knock-outs.

### three.js extrusion

Import `CREST_VIEWBOX`, `crestParts` and `CREST_LAYERS` from `src/brand/crest.js`. Parse each path with `SVGLoader` (`SVGLoader.createShapes`) or `ShapePath`, flip y and centre on the viewBox.

- **Depth.** Suggested depth order: `orbitBack` behind the shield; `shieldBorder` and the facets at 0, with the facets slightly recessed; the I, V and camera proud of the panel; `orbitFront` and `orbitEdge` in front of everything.
- **The gap.** `orbitGap` is a 2D device. In 3D the depth separation does its job.

## Variants and where to use them

`<Logo>` and `<Emblem>` live in `src/components/brand/`. Size them by CSS height only (`className="h-10 w-auto"`).

| Use                                                                         | Code                                                                        | Static file                                                       |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Primary lockup with subtitle, light backgrounds (documents, light sections) | `<Logo variant="primary" subtitle />` (`on-light` is the same)              | `public/brand/innovigil-logo-primary.svg`                         |
| Primary lockup on navy (footer brand block, hero on dark)                   | `<Logo variant="on-dark" subtitle />`                                       | `innovigil-logo-on-dark.svg`                                      |
| Navigation, header (36–44 px tall)                                          | `<Logo variant="on-dark" />` (compact: no subtitle, wordmark 1.18 × larger) | `innovigil-logo-compact-on-dark.svg`                              |
| One colour on dark / on light (engraving, single-colour print, watermarks)  | `<Logo variant="mono-light" />`, `<Logo variant="mono-dark" />`             | `innovigil-logo-mono-light.svg`, `innovigil-logo-mono-dark.svg`   |
| Crest alone (mobile header, startup, social avatar)                         | `<Logo variant="crest" />` or `<Emblem title="InnoVigil" />`                | `innovigil-crest.svg`                                             |
| Crest at 32 px and below                                                    | `<Emblem small />`                                                          | `public/favicon.svg`                                              |
| One-colour crest                                                            | `<Emblem tone="mono" />` (currentColor) or `color="#101B2E"`                | `innovigil-crest-mono-light.svg`, `innovigil-crest-mono-dark.svg` |
| The untouched original                                                      | `<Logo variant="original" />` (`<img>`)                                     | `public/brand/original/innovigil-original-logo.jpeg`              |

- **Aliases.** The Phase-1 names still work: `flat` = `on-dark`, `monogram` = `crest`, and `<Emblem tone="signal" | "gold">` = full colour.
- **Accessibility.** `<Logo>` is `role="img"` with a `<title>` (default "InnoVigil Technologies"). Pass `title=""` when it is decorative, which renders it `aria-hidden`. `<Emblem>` is decorative unless a `title` is given.
- **Ids.** Gradient and clip ids come from React `useId`, so any number of logos can share a page.

Generated rasters:

- `public/apple-touch-icon.png` (180, full bleed);
- `public/icon-192.png` and `public/icon-512.png` (full-bleed navy, with the crest inside the maskable safe zone, a centred circle of 80 % diameter);
- `public/brand/og-image.png` (1200 × 630, navy: the on-dark lockup, a short gold rule and "Innovation meets vigilance" in Montserrat Medium as outlines).

`public/site.webmanifest` uses `#06152E` for both theme and background.

## Minimum sizes and clear space

- **Crest.** On screen: 40 px tall or more with the full master; 32 px and below, use `<Emblem small>`; 16 px is the absolute minimum (favicon only). In print: 10 mm tall.
- **Compact lockup.** On screen: at least 32 px tall, which gives a wordmark cap height of 12 px; 36–44 px for navigation. In print: 30 mm wide.
- **Primary lockup with subtitle.** On screen: at least 160 px tall, which gives a subtitle cap height of 8.6 px. Below that, use the compact lockup. In print: 60 mm wide.
- **Clear space.** For the lockups, leave X on every side, where X is the cap height of "InnoVigil" (124 units, 0.32 × the crest height). For the crest alone, leave 0.25 × the crest width.

## Do

- Use the components or the generated files. Change colours only through `src/brand/palette.js` and run `npm run brand`.
- Use `on-dark` on navy and `primary` on paper and white. Use the mono variants where full colour cannot be reproduced.
- Keep the crest, divider and wordmark in the proportions of the lockups provided.

## Don't

- Retype the wordmark in live text, change its font, weight or spacing, or recolour "Inno" and "Vigil" outside the variants.
- Stretch, rotate, outline, add shadows, glows or bevels, or place the logo on busy imagery without a solid navy or paper field.
- Separate the gold flag from the V, move the camera, or drop the ring from the crest.
- Use red anywhere in the logo. Do not combine the recreated logo with the original raster in one layout.

## Files

| Path                                                                                                               | Contents                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/brand/crest.js`                                                                                               | Crest construction, `CREST_VIEWBOX`, `CREST_ORIGIN`, `crestParts`, `crestPartsSmall`, `crestContours`, `CREST_LAYERS`                                                 |
| `src/brand/path.js`                                                                                                | Vector toolkit: cubic split and offset, ellipse arcs, rounded polygons, smooth curves, serialisation                                                                  |
| `src/brand/wordmark.js`                                                                                            | `WORDMARK_VIEWBOX`, `WORDMARK_BLOCK_VIEWBOX`, `wordmarkParts { inno, vigil, lAccent }`, `subtitleParts { text, glyphs, ruleLeft, ruleRight }`, metrics, font metadata |
| `src/brand/generated/wordmark.js`                                                                                  | Generated Montserrat outlines (do not edit)                                                                                                                           |
| `src/brand/lockup.js`                                                                                              | `lockupLayout({ subtitle })`: primary (original layout) and compact                                                                                                   |
| `src/brand/palette.js`                                                                                             | `BRAND_COLORS`, `CREST_PAINT` (full and flat), `WORDMARK_COLORS` per scheme                                                                                           |
| `src/brand/scene.js`                                                                                               | Framework-free SVG scene for crests and lockups, shared by the components and the build                                                                               |
| `src/brand/svg.js`                                                                                                 | Scene-to-string serialiser for static files                                                                                                                           |
| `src/brand/config.js`                                                                                              | `brandConfig`, `brandSource()`, `ORIGINAL_LOGO`                                                                                                                       |
| `src/components/brand/Logo.jsx`, `Emblem.jsx`                                                                      | React components (scenes rendered as JSX)                                                                                                                             |
| `scripts/build-brand.mjs`                                                                                          | `npm run brand`: the generated wordmark, the SVG files, favicon, PNG icons, OG image and manifest                                                                     |
| `scripts/lib/ttf.mjs`, `scripts/lib/wordmark.mjs`                                                                  | TrueType reader and the wordmark/subtitle specification                                                                                                               |
| `assets/fonts/montserrat/`                                                                                         | Montserrat static TTFs (Medium to Black) and `OFL.txt`                                                                                                                |
| `public/brand/*.svg`, `public/favicon.svg`, `public/*.png`, `public/brand/og-image.png`, `public/site.webmanifest` | Generated outputs                                                                                                                                                     |
| `public/brand/original/innovigil-original-logo.jpeg`                                                               | The client's original, unmodified                                                                                                                                     |
| `src/three/crestGeometry.js`, `src/three/Emblem3D.jsx`                                                             | 3D crest for the WebGL stage: relief built from `crestParts` and `CREST_LAYERS`, gold, enamel and silver materials                                                    |

## Source switch

`src/brand/config.js`:

```js
export const brandConfig = { source: "recreated", approved: false, notes: "…" };
```

- **`source: 'original'`.** Every `<Logo>` variant shows the client's untouched raster instead. It is cropped by an SVG viewBox to the lockup region (35, 117, 1198 × 392), so layouts keep their proportions. `<Emblem>` and `variant="crest"` show the crest region (35, 117, 410 × 392). `variant="original"` always renders the full image as an `<img>`.
- **The Phase-1 key.** `useRedesign: false` is still honoured and means `'original'`.

## Approval

- `approved: false`: the recreation awaits the client's sign-off. `src/content/publication.js` tracks this.
- On approval, set `approved: true` and keep `source: 'recreated'`.
- If the client prefers the supplied artwork, set `source: 'original'`. No other change is needed.
