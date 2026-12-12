# Phase 2 — design direction, contracts and file ownership

Status: working brief for the Phase 2 rebrand (client feedback, December 2026). The lead (orchestrator) owns this file.

## 1. What changes and what stays

The client wants the website moved from black, red and white to the company's **navy, gold and white** identity, with the **original logo recreated**, while keeping the cinematic 3D experience (CCTV model, orbs, startup decoding, transitions).

Keep:

- Architecture: React 19 JSX, Vite, Tailwind 4 tokens, GSAP and Lenis, one shared WebGL stage with DOM anchors, the static fallback, route transitions, the startup sequence.
- The desktop camera behaviour: pointer tracking, slow rotation, scroll travel from hero to statement.
- Content rules: nothing unverified is published (see `docs/PUBLICATION_CHECKLIST.md`).

Change:

- Colour system (below). No red anywhere except form error text.
- The phase-1 minimal IV concept logo is replaced by a faithful recreation of the client's original logo.
- All numbered eyebrow labels, "Fig." captions, viewfinder annotations, the contact clock, terminal-style mono labels and decorative binary are removed.
- Section headings move to sentence case (`.type-heading`). Only page `h1`s, the startup title and the closing call to action stay in uppercase display type (`.type-display`).
- Photography replaces most schematic diagrams on Home, About, Solutions and Industries.
- Mobile camera: sharper rendering (DPR fix) and a deliberate, asymmetric composition.

## 2. Colour system (source: `src/styles/tokens.css`)

| Token | Hex | Role |
| --- | --- | --- |
| `navy-975` | `#040E1F` | Footer, deepest band |
| `navy-950` | `#06152E` | Page background (dark sections) |
| `navy-900` | `#091F3E` | Secondary dark surface (opaque "ink" sections) |
| `navy-800` | `#0D2A52` | Raised / disabled surfaces on dark |
| `navy-700` | `#10376B` | Corporate blue (logo shield), accent text on light |
| `blue-600` | `#0A65B0` | Links and focus rings on light (5.6:1 on paper) |
| `blue-500` | `#0875C9` | Royal blue: graphics, large text, 3D rim light |
| `blue-300` | `#6BB3EE` | Links on dark (8:1 on navy-950) |
| `gold-700` | `#8A6A1C` | Gold text on light (4.8:1) |
| `gold-600` | `#B8892A` | Gold rules on light (decorative only) |
| `gold-500` | `#D4A437` | Metallic gold: CTA fill, h1 accent word, rules, logo |
| `gold-300` | `#E5C77D` | Champagne: hover on dark, focus ring on dark |
| `paper` | `#F7F8FC` | Off-white surfaces, text on dark |
| `ink` | `#101B2E` | Text on light |
| `slate-300` | `#A7B4C7` | Secondary text on dark |
| `slate-400` | `#8C9DB5` | Muted text on dark (6.6:1) |
| `slate-600` | `#55667F` | Muted text on light (5.5:1) |
| `danger` | `#C2312C` | Form error text only |

Themed utilities (follow `[data-theme]` automatically): `text-muted`, `text-accent` (gold-500 on dark, navy-700 on light), `text-link` (blue-300 / blue-600), `outline-focus`. All pairs are contrast-tested in `src/design/tokens.test.js`.

Usage rules:

1. Navy is the canvas, not every section: alternate dark navy bands with off-white (`theme="light"`) sections. Aim for roughly 55 % dark and 45 % light across a page.
2. Gold is an accent, used once or twice per viewport: the primary button, a hairline rule, the accent word of a page `h1`, small marks in the logo. Never gold body text, never every heading gold, never gold glows.
3. Blue is for interaction and supporting graphics: links, focus rings on light, the 3D rim light, map links.
4. No gradients on UI surfaces, no glow borders, no glassmorphism beyond the existing frosted light sections, no neon blue.
5. Text contrast: ≥ 4.5:1 for anything under 24 px. Use the themed utilities instead of opacity tricks for small text.

Phase-1 colour names (`charcoal`, `ink-*`, `steel`, `fog`, `signal*`, `graphite`, `gold`, `brand-navy`, `text-signal-ui`) still exist as aliases **only during migration** and must be gone from `src/` at the end of Phase 2.

## 3. Typography

- Typeface stays Archivo Variable (OFL, self-hosted). IBM Plex Mono is removed from the site: no mono labels.
- `.type-display`: uppercase, wdth 104 (97 on phones), page `h1`s only, plus the startup title and the closing CTA.
- `.type-heading`: sentence case, weight 500, tracking −0.022em, `text-wrap: balance`; sizes `text-heading-xl/lg/md/sm`.
- `.type-kicker`: 13 px sans 600, sentence case: group headings (footer columns, form groups, "Registered office").
- Body: Archivo 400, 16 px / 1.65; ledes `text-lede`. Paragraph measure 34–40 rem max.
- Words must never break inside a heading: `overflow-wrap: normal`, sizes chosen so the longest word fits at 320 px.
- Uppercase is not used in body copy, buttons are sentence case or short uppercase nav style (`.type-nav`).

## 4. Removal list (mandatory)

- `[ 0X ]` numbered eyebrow labels and their `Label` wrappers above headings, on every page and shared component.
- Index numbers in lists (solution 01–10, sector 01–12, values 01–06, "Phase 01", "F1/F2", nav superscripts, mobile menu numbers).
- `Fig. 0X` captions, the hero caption, camera viewfinder (REC dot, CAM 01, clock, corners, crosshair).
- Contact page clock and "Local time · Mumbai".
- Startup bottom label and `000%` counter (a thin gold progress line replaces it).
- Route transition "[ 0X ] Loading" label.
- The footer's giant wordmark.
- Binary decoding on section headings: keep it only for the startup title, page `h1`s and the route-transition destination name.
- "Signal lost" style copy on the 404 page.

Keep meaningful small text: form labels, footer group headings, the footer disclaimer "3D camera model shown for illustration only", legal name, address.

## 5. Layout principles

- Each section has its own composition: editorial splits, full-bleed photographs, structured lists, alternating image/text rows, minimal grids. No sequence of "big heading + identical cards".
- Hairline rules in `line` / `line-ink-strong`; gold hairlines (`line-gold`) sparingly as section dividers.
- Photographs: 4:5, 4:3, 3:2 or 16:9 crops; no rounded corners; subtle reveal animation; captions only when useful.
- Section rhythm: `py-section` (5–11 rem); avoid hero heights that leave empty screens on phones.

## 6. Contracts between agents

### 6.1 Logo (`src/components/brand/Logo.jsx`, owner: Brand)

```jsx
<Logo variant="primary" | "on-dark" | "on-light" | "mono-light" | "mono-dark" | "crest" | "original"
      subtitle={boolean} className="h-10 w-auto" title="InnoVigil Technologies" />
<Emblem className title />   // the recreated crest (shield, camera, IV, ring)
```

- Phase-1 names keep working as aliases until the frontend migrates: `flat` → `on-dark`, `monogram` → `crest`.
- `src/brand/config.js`: `brandConfig.source = 'recreated' | 'original'`, switching every placement.
- 3D-ready geometry: `src/brand/crest.js` exports `CREST_VIEWBOX` and `crestParts` (closed absolute M/L/C/Z paths, holes wound opposite, y-down) for the shield, border, facets, I, I-flag, V, camera parts and orbit ring.

### 6.2 Photography (`src/content/photography.js`, owner: Content)

```js
export const photoWidths = [640, 1024, 1600, 2200];
export const photos = { [id]: { base: '/images/photos/<id>', width, height, alt, focal: 'x% y%',
  credit: { name, url }, source: 'Unsplash' | 'Wikimedia Commons' | ..., sourceUrl, licence, licenceUrl,
  illustrative: true } };
export const solutionPhotos = { [solutionId]: photoId };   // all 10 solutions
export const industryPhotos = { [industryId]: photoId };   // all 12 industries
export const featurePhotos = { homeIntro, aboutOverview, aboutApproach, solutionsHero, industriesHero, contact };
```

Files: `${base}-${w}.avif` and `${base}-${w}.webp` for every width ≤ the master width. The frontend renders them through `src/components/ui/Photo.jsx`.

### 6.3 WebGL anchors (owner: 3D/Motion)

`useStageAnchor(id, ref, options)` with `options = { group: 'camera' | 'emblem', yaw, pitch, roll, fill, fit: 'bounds' | 'sphere', light, track, mobile: { ...overrides } }`.
`fit: 'bounds'` (default for the camera) frames the model's projected bounding box at its resting pose, so it fills the slot without clipping.
Orb presets per section via `data-orbs="<preset>"`; `data-orbs="off"` lets orbs drift out and lets the stage idle.

### 6.4 BinaryReveal (owner: 3D/Motion)

`digitClassName` accepts a string or an array (cycled per character) so digits can mix gold and blue; default gold.

## 7. File ownership (Phase 2, round 1)

| Owner | Paths |
| --- | --- |
| Lead | `docs/PHASE2_DIRECTION.md`, `src/design/**`, `src/three/Emblem3D.jsx` (round 2), integration |
| Agent 2 Brand | `src/brand/**`, `src/components/brand/**`, `public/brand/**`, `public/favicon.svg`, `public/icon-*.png`, `public/apple-touch-icon.png`, `public/site.webmanifest`, `scripts/build-brand.mjs`, `assets/fonts/**`, `docs/BRAND.md` |
| Agent 3 3D/Motion | `src/three/**` (not `Emblem3D.jsx`), `src/lib/device.js`, `src/components/motion/**`, `src/components/loader/**`, `scripts/render-camera-fallback.mjs`, `scripts/camera-fallback/**`, `public/images/camera-fallback*`, `docs/MODEL_NOTES.md`, e2e: `navigation.spec.js`, `startup.spec.js`, `webgl.spec.js`, `stage.spec.js`, new `transitions.spec.js`; unit: `src/lib/binary.test.js` |
| Agent 4 Frontend | `src/styles/**`, `src/pages/**`, `src/components/{home,ui,layout,contact}/**`, `src/hooks/**`, `src/content/pages.js`, `src/App.jsx`, `src/main.jsx`, `index.html`, `vite.config.js`, `public/robots.txt`, `public/_headers`, `vercel.json`, e2e: `helpers.js`, `routes.spec.js`, `responsive.spec.js`, `a11y.spec.js`, `contact.spec.js`, `content.spec.js`, `leadership.spec.js`, `resilience.spec.js` |
| Agent 5 Content | `src/content/**` except `pages.js`, `scripts/optimize-images.mjs`, new `scripts/optimize-photos.mjs`, `assets/photography/**`, `public/images/photos/**`, `public/images/leadership/**`, `docs/PUBLICATION_CHECKLIST.md`, `docs/PHOTO_CREDITS.md`, `docs/BUSINESS_INFORMATION.md`, `docs/pending/**` |

Shared working tree: builds and tests may briefly fail while another agent is mid-edit. Wait and retry; never edit a file you do not own. Use your own build output and preview port (see each brief) so you do not overwrite `dist/` while someone is testing.
