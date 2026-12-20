# InnoVigil Technologies — website

Corporate website for InnoVigil Technologies Private Limited (electronic security, surveillance and system integration, Mumbai).

React 19 (JavaScript/JSX) · Vite 8 · Tailwind CSS 4 · React Router 7 · GSAP + ScrollTrigger · Lenis · three.js / React Three Fiber / Drei · Playwright · Vitest. No backend.

> Content status: the company profile is a draft. Everything that needs client approval before publication is listed in [docs/PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) and `src/content/publication.js`.

## Requirements

- Node.js 22.12 or later (tested on 22.16).
- For end-to-end tests: Playwright's Chromium (`npx playwright install chromium`). For `npm run test:cross`, also WebKit and Firefox (`npx playwright install webkit firefox`).

## Run locally

```powershell
npm install
npm run dev            # http://localhost:5173
```

Useful URL switches (development and production):

| Query                   | Effect                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `?intro=1` / `?intro=0` | Force or skip the startup sequence (it otherwise plays once per browser session).               |
| `?webgl=off`            | Force the static (no-WebGL) stage.                                                              |
| `?webgl=force`          | Allow the WebGL stage on software renderers (SwiftShader), which normally get the static stage. |

## Build and preview

```powershell
npm run build          # outputs dist/
npm run preview        # http://localhost:4173 (serves dist/)
```

## Quality checks

```powershell
npm run lint                                  # ESLint
npm test                                      # Vitest unit tests (content rules, brand geometry, binary decoder, 3D framing, orb presets)
npm run build; npm run test:e2e               # Playwright, Chromium (starts/reuses the preview server on :4173)
npx playwright test --project=webgl --no-deps # WebGL-only specs on their own
npm run test:cross                            # WebKit (iPhone 13 profile, desktop) and Firefox (desktop), emulated
npm run test:perf                             # FCP / LCP / CLS / bytes, needs `npm run preview` running
npm run screenshots                           # docs/screenshots/final-review/capture/ (or --out=<dir>), needs `npm run preview` running
```

`npm run screenshots` never writes into the earlier evidence folders (`docs/screenshots/*.png`, `docs/screenshots/phase-2/`). Results of the last run are in [docs/QA_REPORT.md](docs/QA_REPORT.md).

### Enquiry form with an endpoint (mock)

`tests/e2e/enquiry-configured.spec.js` checks validation, sending, success and failure against a build that has an endpoint. Nothing leaves the browser: the endpoint is on the reserved `.invalid` domain and the spec intercepts every request to it. Without `QA_ENQUIRY_ENDPOINT` the spec is skipped (6 skipped tests in a normal `npm run test:e2e`).

```powershell
$env:VITE_ENQUIRY_ENDPOINT='https://enquiry.mock.invalid/submit'
npx vite build --outDir .research/final-review/build-mock
npx vite preview --outDir .research/final-review/build-mock --port 4181 --strictPort --bypass-lock
# in a second terminal:
$env:QA_BASE_URL='http://localhost:4181'; $env:QA_ENQUIRY_ENDPOINT='https://enquiry.mock.invalid/submit'
npx playwright test tests/e2e/enquiry-configured.spec.js --project=chromium
```

`--bypass-lock` lets this preview run next to the one on :4173 (Vite 8 otherwise allows one preview per project). Run `Remove-Item Env:VITE_ENQUIRY_ENDPOINT` before the next `npm run build`, or the mock endpoint ends up in `dist/`. Against this build, the `contact.spec.js` test that expects a disabled form fails, as it should.

## Configuration

Copy `.env.example` to `.env.local` and rebuild.

| Variable                | Purpose                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SITE_URL`         | Production origin. Enables canonical URLs, `og:url`, absolute `og:image` and the JSON-LD `url`.                           |
| `VITE_ENQUIRY_ENDPOINT` | HTTPS endpoint that receives the enquiry form as a JSON `POST`. While unset, the form stays visibly disabled and says so. |

### Search indexing

Builds are not indexable by default, so preview deployments stay out of search results. Unless the build sets `VITE_ALLOW_INDEXING=true`, `index.html` gets `<meta name="robots" content="noindex, nofollow">` on every route and the generated `robots.txt` contains `Disallow: /`. For the approved production build, set `VITE_ALLOW_INDEXING=true` and `VITE_SITE_URL`: `robots.txt` then allows crawling and points to a generated `sitemap.xml` with the six routes. The 404 page is `noindex` in every mode. Both files are written by the `searchIndexing` plugin in `vite.config.js` (there is no `public/robots.txt`).

Other switches live in code so that they are reviewed with the content:

- `src/content/publication.js` → `flags.showRegistrationParticulars` (CIN and incorporation date; also requires `company.registration.verified`), `flags.portraitTreatment` (`'mono'` or `'colour'`).
- `src/brand/config.js` → `useRedesign: false` reverts every logo placement to the original supplied logo.

## Fonts

Manrope Variable (headings) and Inter Variable (body, navigation, controls), both OFL, from `@fontsource-variable/manrope` and `@fontsource-variable/inter`. Only the Latin subsets are used. `src/styles/index.css` declares them (one woff2 file each, `font-display: swap`) together with metric-matched local fallbacks (`Manrope Fallback`, `Inter Fallback`), which keep line breaks stable while the files load. In builds, the `preloadFonts` plugin in `vite.config.js` adds `<link rel="preload">` tags for the two hashed files to `index.html`. Typography rules: [docs/PHASE2_DIRECTION.md](docs/PHASE2_DIRECTION.md) §3.

## Asset scripts

| Command                   | Output                                                                                                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run images`          | Founder portrait derivatives (AVIF/WebP, 480/800/1200) in `public/images/leadership/` from `references/`.                                                                                                                                                    |
| `npm run brand`           | Logo SVGs, favicon, app icons and OG image from `src/brand/crest.js` and `src/brand/wordmark.js`.                                                                                                                                                            |
| `npm run render:fallback` | Stills of the supplied 3D camera, one set per camera slot (`public/images/camera-fallback-{hero,hero-phone,statement}-*.webp`, listed in `src/three/cameraStills.js`). Re-run after any change to a pose, the framing, materials, lights or the slot layout. |

Original client files in `references/` are never modified.

## Deploy

The site is a static single-page app: upload `dist/` to any static host or CDN. Two server rules are needed:

1. **SPA fallback:** unknown paths must serve `/index.html` with status 200, so that `/leadership` or `/solutions#iot` work on a direct visit.
2. **Caching:** files in `/assets/` are content-hashed; cache them for a year (`immutable`). Do not cache `index.html` long-term.

Ready-made configuration:

- **Netlify / Cloudflare Pages:** `public/_redirects` (copied into `dist/`).
- **Vercel:** `vercel.json`.
- **Nginx:**

  ```nginx
  location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; try_files $uri =404; }
  location / { try_files $uri $uri/ /index.html; }
  ```

- **Apache:** enable `mod_rewrite` and add `FallbackResource /index.html` to the virtual host or `.htaccess`.

Enable gzip or Brotli on the host (the WebGL chunk is about 1.07 MB raw, 289 KB gzip, 238 KB Brotli). Before going live, set `VITE_SITE_URL`, add `sitemap.xml` and reference it from `public/robots.txt`, and complete the publication checklist.

## Project map

| Path              | Contents                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/content/`    | All business copy and data (single source of truth). Founder display names: `founders.js`.                                                   |
| `src/pages/`      | Six routes plus the 404 page, lazily loaded except Home.                                                                                     |
| `src/components/` | Layout (header, menu, footer), motion primitives (BinaryReveal, reveals, Lenis, route transitions), UI pieces, the startup sequence. |
| `src/three/`      | The shared WebGL stage: orbs, CCTV camera (rig, poses, stills), 3D emblem, static fallback.                                                  |
| `src/brand/`      | Emblem and wordmark geometry shared by SVG and three.js.                                                                                     |
| `src/styles/`     | Design tokens (`tokens.css`) and global styles.                                                                                              |
| `docs/`           | Architecture, brand, model notes, publication checklist, QA report, screenshots.                                                             |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the runtime design, [docs/BRAND.md](docs/BRAND.md) for the identity and [docs/MODEL_NOTES.md](docs/MODEL_NOTES.md) for the 3D model.
