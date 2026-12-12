# QA report: InnoVigil Technologies website

Last full run: 7 December 2026, against the production build (`npm run build`, Vite 8.4.1) served by `vite preview` on `http://localhost:4173`.

## Summary

| Check                 | Result                                                                              |
| --------------------- | ----------------------------------------------------------------------------------- |
| Playwright end-to-end | **215 of 215 pass** (11 spec files, 1.8 min). No expected-failure markers remain.   |
| Vitest unit tests     | **127 of 127 pass** (content rules, brand geometry, binary decoder, logo variants). |
| ESLint                | No errors, no warnings.                                                             |
| Production build      | Succeeds.                                                                           |

History:

1. **First QA pass:** 12 defects were found (DEF-01 to DEF-12; DEF-09 was reclassified as an observation). All 11 remaining defects are now fixed, and the tests that tracked them pass without markers.
2. **Independent review:** an engineer who did not write the code reviewed it and reported 29 findings. Most were fixed. A new `resilience.spec.js` covers the main ones. What remains is listed under "Open items" below.

## Environment

| Item    | Value                                                                               |
| ------- | ----------------------------------------------------------------------------------- |
| OS      | Windows 11, AMD Ryzen 7 4800H (8 cores / 16 threads), 16 GB RAM, shared with an IDE |
| Node    | 22.16.0                                                                             |
| Browser | Playwright 1.65.2, Chromium headless shell 159.0.8154.6                             |
| GPU     | None. WebGL is SwiftShader (software).                                              |

The app treats software WebGL as "no hardware WebGL", so default runs exercise the **static stage**. `?webgl=force` turns on the real WebGL stage for the WebGL-specific tests and screenshots.

Launch flags:

- **`chromium` project:** `--enable-unsafe-swiftshader --ignore-gpu-blocklist`.
- **`webgl` project:** adds `--use-angle=swiftshader` and runs one test at a time.
- **Why the split:** with `--use-angle=swiftshader` on every context, compositing also ran in software and lazy routes stalled for 5–20 s before their first frame (`tests/tools/gl-flags.mjs`).

## How to run

```powershell
npm run build
npx playwright test                               # starts or reuses the preview server on :4173
npx playwright test --project=webgl --no-deps     # WebGL specs on their own
npm run preview                                   # needed by the next two commands
npm run test:perf                                 # tests/perf/results.json
npm run screenshots                               # docs/screenshots/
npm test                                          # Vitest
```

## Test inventory

| Spec                 | Tests | What it covers                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------- | ----: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `routes.spec.js`     |    14 | Every route: one h1 with the expected text, route title and description, landmarks, skip link, no console or page errors. Exactly one `<title>` and one meta description in `<head>`.                                                                                                                                                                                                                     |
| `responsive.spec.js` |   144 | 10 widths (320–1920) × 7 routes. Checks: no horizontal overflow, no text past the viewport, headings fit their columns, header clear of the h1, targets ≥ 24 × 24 px. On phones the camera slot sits inside the viewport, below the header and clear of the h1. Phone landscape at 844 × 390 and 667 × 375.                                                                                               |
| `navigation.spec.js` |    11 | Primary nav with route transitions and `aria-current`. Focus moves to the new page's h1. Back and forward. Skip link. Mobile menu: dialog, focus trap, Escape. Deep links (`/solutions#iot`) on desktop, phone and reduced motion. Industries → Solutions links.                                                                                                                                          |
| `startup.spec.js`    |     5 | Plays once per session. Binary digits in the first frames, accessible name, hand-over in under 6 s, header clickable at hand-over. Reduced motion: under 2.5 s, final text immediately, no cursor, no Lenis.                                                                                                                                                                                              |
| `stage.spec.js`      |     3 | Software GL and `?webgl=off` get the static stage and the pre-rendered camera still.                                                                                                                                                                                                                                                                                                                      |
| `webgl.spec.js`      |     3 | `?webgl=force` on desktop and phone: one shared canvas, the camera drawn in the hero slot (pixel variance), the still faded out. Startup with WebGL hands over in under 6 s.                                                                                                                                                                                                                              |
| `leadership.spec.js` |     5 | Names and designations, biographies verbatim from `src/content/leadership.js`, portraits loaded with `object-fit: cover` in a 4:5 box, alt text with names, phone order (portrait, name, designation, biography).                                                                                                                                                                                         |
| `contact.spec.js`    |     6 | Office address, map link opens safely in a new tab, no `mailto:`/`tel:` links anywhere, enquiry submit is not active and explains why, all controls labelled.                                                                                                                                                                                                                                             |
| `content.spec.js`    |    10 | 21 forbidden terms (OEM brands, project references, certifications, pan-India, testimonials) absent from text, attributes and JSON-LD on every route. Illustration disclaimer present.                                                                                                                                                                                                                    |
| `a11y.spec.js`       |     8 | Image alt text, landmarks, heading order, control names. Contrast of small mono labels ≥ 4.5:1 on dark, light and ink surfaces.                                                                                                                                                                                                                                                                           |
| `resilience.spec.js` |     6 | A route chunk that fails to download shows a recovery panel and the header survives. A failed camera-model download keeps the WebGL stage and shows the still, with no page errors. Back restores scroll position. The page is inert during the intro and Escape skips it. A focused header link brings the hidden header back. The mobile menu's own close button works and the page behind it is inert. |

## Defects from the first QA pass (all fixed)

| ID     | Was                                                            | Fix                                                                                                                                 | Verified by                                              |
| ------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| DEF-01 | Two `<title>`s and two meta descriptions per route             | `Seo.jsx` now updates the single set of tags shipped in `index.html`                                                                | `routes.spec.js`                                         |
| DEF-02 | `/solutions` scrolled sideways at 320 px                       | Row grids use `minmax(0,1fr)` and a fluid title size                                                                                | `responsive.spec.js`, `docs/screenshots/retest/def-02-…` |
| DEF-03 | Industries sector titles overlapped the description at 1024 px | Title spans the full row; description sits below                                                                                    | `responsive.spec.js`, `retest/def-03-…`                  |
| DEF-04 | Home "Founded on experience." wider than its column            | Column-specific size at `lg`                                                                                                        | `responsive.spec.js`, `retest/def-04-…`                  |
| DEF-05 | About h1 and "Company information" wider than their columns    | New headline, wider columns, `overflow-wrap` safety net                                                                             | `responsive.spec.js`, `retest/def-05-…`                  |
| DEF-06 | Home h1 below the fold in phone landscape                      | `short:` variant places the camera beside the headline                                                                              | `responsive.spec.js`, `retest/def-06-…`                  |
| DEF-07 | Direct deep links stopped short of the target                  | `lenis.resize()` before scrolling; scroll repeated after web fonts load                                                             | `navigation.spec.js`, `retest/def-07-…`                  |
| DEF-08 | Fading intro overlay swallowed clicks for ~0.7 s               | `pointer-events: none` at hand-over                                                                                                 | `startup.spec.js`                                        |
| DEF-10 | Small labels below 4.5:1 contrast                              | Themed steel (`#8F908B` dark / `#5A5B56` light); small red text uses `#FF4D57` on dark and `#B8061A` on light; button red `#D1061C` | `a11y.spec.js`                                           |
| DEF-11 | Camera model preloaded on every device                         | Preload only after hardware WebGL is detected                                                                                       | network log in the perf run                              |
| DEF-12 | Leadership LCP delayed by a fade-in                            | Hero intro animates with transform only                                                                                             | perf table (desktop LCP 1940 → 468 ms)                   |

## Independent review: what changed

Fixed and covered by tests:

- **Robustness:**
  - A failed route chunk shows a recovery panel and reloads once; the header and footer stay usable.
  - The camera model is loaded outside React rendering (`src/three/loadCameraModel.js`). A failed download no longer drops the WebGL stage or raises an uncaught error.
  - The still image stays in the camera slot until the live model draws, then cross-fades.
  - A failed hover prefetch no longer reloads the page.
- **Accessibility:**
  - The page is inert during the intro. Escape skips the intro, and the loader announces when the site is ready.
  - The header reappears when a link inside it gets focus.
  - The mobile menu has a close button inside the dialog and makes the page behind it inert.
  - Focus moves to the new page's h1 after a route change.
  - The disabled-form explanation sits above the form, and the submit button stays focusable.
  - The Home industries preview is no longer a live region.
- **Navigation:** Back and Forward restore the saved scroll position per history entry.
- **Content:**
  - "Vendor-neutral" was replaced with the profile's multi-brand wording.
  - Wording that implied commitments was softened: "shortly", "promptly" and the hashtag label were removed.
  - `pages.js` is now included in the forbidden-terms unit test.
- **Design:**
  - Each interior hero has its own headline and composition:

    | Page       | Hero              |
    | ---------- | ----------------- |
    | Solutions  | Schematic plate   |
    | Industries | Sector index      |
    | Leadership | Founder index     |
    | Contact    | Registered office |

  - Heroes are shorter on phones.
  - Red accents are limited to page headlines, the closing call to action and the 404.
  - The 3D emblem is now titanium and paper-white with a red lens, without the gold ring.
  - Orbs have a Fresnel rim and keep clear of the navigation band.
  - The phone camera slot is capped at 36 % of the viewport height, and the phone hero label is shorter.

- **Performance:**
  - Orb geometry is welded and less subdivided: on high-tier devices each orb went from about 100,900 shaded vertices to 8,412.
  - Rendering drops to about 15 fps while a frosted section fills the screen and stops behind opaque sections.
  - With reduced motion, frames render only on demand.
  - The default GPU power preference is used.
  - The hero still has high fetch priority.
  - The per-frame anchor list is cached.
- **Maintenance:**
  - Dead exports were removed and the JS tokens synced with the CSS tokens.
  - The ESLint override is scoped to `src/three/`.
  - Security headers were added (`public/_headers`, `vercel.json`) and the manifest declares a maskable icon.
  - `useRedesign=false` now reverts every logo placement, including the monogram.

Open items (not fixed):

| Item                                                      | Why                                                                                                                                                                                                                           |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No email, telephone or connected enquiry form             | Needs the client: contact details are "To be updated" in the profile and no submission service is chosen.                                                                                                                     |
| Portrait-to-name mapping unconfirmed                      | Needs the client. The mapping is inferred from biography pronouns only.                                                                                                                                                       |
| "Proposed" offering wording dropped from the introduction | Needs client sign-off (checklist item `company-introduction`).                                                                                                                                                                |
| No pre-rendering                                          | All routes render client-side. Link previews see only the `index.html` defaults, and phone FCP is about 2 s on the throttled profile. Pre-rendering the six routes would fix both.                                            |
| Search indexing allowed                                   | `robots.txt` allows indexing. Add `noindex` for preview deployments until sign-off.                                                                                                                                           |
| Back pressed while the transition panel covers the page   | The panel can stay up for up to about 2.5 s.                                                                                                                                                                                  |
| Minor                                                     | The phone hero's primary button sits just below the fold at 390 × 844. Collapsed Solutions rows are not found by find-in-page. The main font is not preloaded. The static stage uses the same orb positions on every section. |

## Performance

`npm run test:perf`, medians of 3 cold-cache runs, `?intro=0`, static stage unless noted.

- **Desktop:** 1440 × 900, no throttling.
- **Mobile:** 390 × 844 at 2×, CPU throttled 4×, 150 ms latency, 1.6 Mbps down.
- **Byte counts:** sizes as transferred from the gzip-compressing preview server.

| Case                                          |     FCP |      LCP |   CLS | Transferred | Requests |       JS |  TBT\* |
| --------------------------------------------- | ------: | -------: | ----: | ----------: | -------: | -------: | -----: |
| desktop `/`                                   |  204 ms |   240 ms | 0.004 |    300.1 KB |       11 | 169.4 KB |   0 ms |
| desktop `/leadership`                         |  152 ms |   468 ms | 0.000 |    288.7 KB |       13 | 173.1 KB |   0 ms |
| mobile `/`                                    | 2268 ms |  2888 ms | 0.001 |    311.5 KB |       11 | 169.4 KB | 270 ms |
| mobile `/leadership`                          | 1816 ms |  2732 ms | 0.001 |    317.9 KB |       14 | 173.1 KB | 261 ms |
| desktop `/?intro=1&webgl=force` (SwiftShader) |  232 ms | 5380 ms† | 0.003 |    633.1 KB |       13 | 445.2 KB | 471 ms |

\* TBT approximated from long tasks after FCP.
† Page content stays hidden by design until the intro hands over, so LCP is the hero text after the intro.

Startup with the WebGL stage (desktop, SwiftShader):

| Event                                         |  Median | Runs                |
| --------------------------------------------- | ------: | ------------------- |
| Overlay and binary digits appear (same frame) |  204 ms |                     |
| Hand-over                                     | 2712 ms | 3290, 2712, 2679 ms |
| Overlay removed                               | 3276 ms |                     |

Before the review fixes the hand-over median was 4407 ms.

WebGL chunk (`Stage-*.js`, lazy, requested only on hardware WebGL devices):

| Measure |        Size |
| ------- | ----------: |
| Raw     | 1,043,835 B |
| gzip    |   281,247 B |
| Brotli  |   231,458 B |

LCP elements:

| Case                  | LCP element            |
| --------------------- | ---------------------- |
| desktop `/`           | camera still (600 w)   |
| mobile `/`            | camera still (1200 w)  |
| desktop `/leadership` | hero paragraph         |
| mobile `/leadership`  | first founder portrait |

## Screenshots (`docs/screenshots/`)

| Files                                                                        | Content                                                                               |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `desktop-*.png`                                                              | 1440 × 900, top of each route and the 404 (static stage)                              |
| `mobile-*.png`                                                               | 390 × 844, top of each route and the 404 (static stage)                               |
| `desktop-home-webgl.png`, `mobile-home-webgl.png`, `desktop-about-webgl.png` | `?webgl=force`: live camera and orbs, 3D emblem                                       |
| `startup-desktop-300.png`, `-900`, `-1600`, `startup-mobile-900.png`         | `/?intro=1&webgl=force` at the named times (actual capture times are in `index.json`) |
| `startup-desktop-1600-static.png`                                            | Startup on the static stage                                                           |
| `retest/def-*.png`                                                           | The first-pass defect locations after the fixes                                       |

## Limitations

- **Browsers:** Chromium only. No real Safari/iOS, Firefox or Android device testing. iOS `svh`/`lvh`, safe areas and backdrop-filter cost are untested.
- **Rendering:** software GL only. Frame rate, shader compile time and visual quality on real GPUs are not measured. WebGL timings here are pessimistic.
- **Phones:** mobile numbers come from CPU and network throttling, not a phone.
- **Accessibility:** automated checks only. No axe, no screen-reader session, no zoom or forced-colours testing.
- **Enquiry form:** tested only in its unconfigured state.
- **Measurement noise:** a shared workstation makes timings comparable with each other, not with field data.
