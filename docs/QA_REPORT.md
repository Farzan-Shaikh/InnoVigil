# QA report: InnoVigil Technologies website

## Enquiry email through Resend, 23 December 2026

| Check                             | Result                                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| ESLint, production build          | 0 problems; succeeds                                                                                     |
| Vitest                            | 367 of 367 pass, 47 of them for the function and its configuration (real Resend SDK, fake network)       |
| Playwright, `chromium`            | 355 of 355 pass, including `enquiry.spec.js` on phone and desktop sizes                                  |
| Playwright, `webgl`               | 9 of 9 pass                                                                                              |
| `vercel dev` (CLI 62.7.0)         | Function, pages and Vite modules answer correctly, against a local stand-in for Resend                   |

A real test enquiry sent from the local site arrived in Gmail. The confirmation panel and the email layout with the attached logo came after that test, and were checked in Chromium only.

Not verified: a Vercel deployment, the new email layout in Gmail and Outlook themselves, and WebKit and Firefox.

---

## Final refinement round (client delivery), 20 December 2026

Production build (`npm run build`, Vite 8.4.1) served by `vite preview` on :4173. The baseline is the build before this round (`.research/final-round/build-before`), measured on the same machine on the same day. Nothing was committed, pushed or deployed.

### Results

| Check                                                            | Result                                                                                                                                                            |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint (`npm run lint`)                                          | 0 problems                                                                                                                                                        |
| Vitest (`npm test`)                                              | **318 of 318 pass** (17 files; new: `src/three/orbGeometry.test.js`, `src/components/ui/sizes.test.js`)                                                           |
| Production build (`npm run build`)                               | Succeeds                                                                                                                                                          |
| Playwright (`npm run test:e2e`, projects `chromium` and `webgl`) | **334 passed, 6 skipped, 0 failed** (5.6 min). The 6 skipped are `enquiry-configured.spec.js`, which needs a build with an endpoint |
| Playwright cross-engine (`npm run test:cross`)                   | **35 passed, 1 skipped, 0 failed** (WebKit iPhone 13 profile, WebKit desktop, Firefox desktop; the skip is the desktop-only accordion test on the iPhone profile) |
| `npm run test:perf` (medians of 3 cold runs)                     | CLS 0.000 in every case. See the table below (`tests/perf/results.json`).                                                                                         |

| Case                               | FCP     | LCP     | TBT    |
| ---------------------------------- | ------- | ------- | ------ |
| desktop `/`                        | 184 ms  | 188 ms  | 0 ms   |
| desktop `/leadership`              | 136 ms  | 476 ms  | 0 ms   |
| mobile `/`                         | 2460 ms | 2752 ms | 0 ms   |
| mobile `/leadership`               | 2144 ms | 2820 ms | 49 ms  |
| SwiftShader `?intro=1&webgl=force` | 208 ms  | 6108 ms | 330 ms |

SwiftShader hand-over: 4039 ms (runs 2647, 4251, 4039). The previous round reported TBT 2920 ms and a 4708 ms hand-over for the same case. Those runs were not interleaved with these, so treat the comparison as indicative.

Spec changes for this round's intentional changes:

- `founders.spec.js`: the founders are off Home; Leadership has a "Full biography" button.
- `content.spec.js`: no "illustrative" disclaimer on any route; camera still alt "CCTV security camera".
- `design.spec.js`: navigation and solution outline icons allowed, still no arrows.
- `navigation.spec.js`: an icon on every primary link; the Industries solution links sit in the sector's details panel.
- `photos.spec.js`: six featured Home photographs; `sizes` compared with the cover-drawn width.
- `startup.spec.js`: no custom cursor.
- `stage.spec.js` and `resilience.spec.js`: new alt text.

New regression specs:

- `final-round.spec.js`:
  - navigation icons (6 items, 15–17 px in the header, 18–20 px in the menu, `aria-hidden`);
  - no custom cursor on any route;
  - all 10 solutions with icons;
  - all 12 sectors in their 3 groups, with details on demand and by deep link;
  - with the static stage, the camera still never visible on another route.
- `webgl.spec.js`: per-frame camera log through header links, Back and the mobile menu (0 frames drawn off Home); mouse tracking; touch drag through CDP touch events (a vertical swipe scrolls 100+ px without turning the camera; a horizontal drag turns it).
- `responsive.spec.js`: adds 412 × 915 and 820 × 1180, and checks the phone hero camera placement at 320–430 px.

### Environment, stated plainly

- **Machine:** a Windows 11 laptop, AMD Ryzen 7 4800H with integrated AMD Radeon graphics, 144 Hz screen.
- **Playwright specs:** headless Chromium, WebKit and Firefox builds. WebGL runs on SwiftShader (software) there.
- **Hardware-GPU measurements:** Google Chrome with ANGLE Direct3D 11 on the integrated Radeon. That is one integrated laptop GPU, not a range of devices.
- **Mobile:** browser emulation only (viewport, touch events, device pixel ratio). No physical phone or tablet was used.

### What changed, by item of the brief

- **Founders off Home.** The section is removed. The founders remain on Leadership, in About's Directors row and in the JSON-LD.
- **Camera over other pages.** Fixed. See `docs/MODEL_NOTES.md`, "Final round". Per-frame logs show 0 frames with the camera drawn on another route via the header, the mobile menu and Back. It returns on Home.
- **Desktop tracking.** Time to 90 % of a pointer step went from 0.9–1.1 s to 0.13–0.25 s.
- **Mobile drag.** A horizontal drag turns the camera. A vertical swipe scrolls the page. Momentum, a hold, then an eased return.
- **Mobile placement.** Upper right, centre at 58–59 % of the width at 320–480 px. The stills were re-rendered.
- **Disclaimer.** Removed from the footer and the alt text. Licence records stay in `docs/PHOTO_CREDITS.md` and `docs/PUBLICATION_CHECKLIST.md`.
- **Content.** Initially visible words, desktop/mobile, before → after (`.research/final-round/words-*.json`):

  | Page       | Before  | After   | Change     |
  | ---------- | ------- | ------- | ---------- |
  | Home       | 540/465 | 322/290 | −40/−38 %  |
  | About      | 554     | 408     | −26 %      |
  | Solutions  | 478/422 | 294/238 | −38/−44 %  |
  | Industries | 559/540 | 191/191 | −66/−65 %  |
  | Leadership | 334     | 164/149 | −51/−55 %  |
  | Contact    | 170     | 170     | form first |

  Industries and Leadership went past the 25–35 % target because their detail moved behind buttons ("Details", "Full biography"); none of it was deleted or reworded.

- **Leadership.** The two founders' names now start at the same height at every side-by-side width. They were 24 px apart at 1280, 1366 and 1920 px because their text blocks wrapped differently; this was found during the final visual review and is covered by `final-round.spec.js`.

- **Navigation icons.** Lucide outline icons (ISC licence), aria-hidden, in the header and the mobile menu.
- **Cursor.** The custom cursor is removed; the site uses native cursors.
- **Startup loader.** Shader programs are linked in the background, and the probe runs in a worker. Interleaved A/B, used browser profile, 1440 × 900, medians of 4 (`.research/final-round/loader/ab-used-1x.json`):

  | Measure                       | Before  | After  |
  | ----------------------------- | ------- | ------ |
  | Longest frame gap             | 986 ms  | 167 ms |
  | Frames over 100 ms            | 5       | 1      |
  | Long-animation-frame time     | 2528 ms | 603 ms |
  | Frames drawn during the intro | 131     | 370    |
  - Fresh profile: longest gap 806 → 271 ms. The remaining gaps are Chrome's own GPU start-up before first paint.
  - 4× CPU throttling: longest gap 1840 → 1167 ms. Frames still drop there, from JavaScript work.
  - Main-thread WebGL stalls over 6 ms: 2229 → 6 ms in total.

- **Animations.**
  - Reveal 0.9 → 0.7 s.
  - Heading mask 1.1 → 0.9 s.
  - Image reveal 1.4 → 1.0 s.
  - Route transition cover 0.40 → 0.36 s and reveal 0.50 → 0.45 s.
  - The stage draws at about 30 fps when only ambient drift moves. Idle main-thread time fell from 130–185 to 53–86 ms per second on the 144 Hz screen.
  - Lenis runs per frame only while it scrolls.
  - Reduced motion is unchanged.
- **Images.** `sizes` now accounts for `object-fit: cover`. The audit found 0 under-resolved images (16 before the fix). The Industries band master is now 3200 px.
  - The two founder portraits are the softest originals on the site: ask the client for higher-resolution files.

### Screenshots

- `docs/screenshots/final-round/before/`: the previous build, full pages at 1440 and 390.
- `docs/screenshots/final-round/after/`: this build, full pages at 1440 and 390, and `widths/` with every route's first screen at 1280, 1366, 1440, 1536, 1920, 768, 820, 1024, 320, 360, 375, 390, 412 and 430 px.
- `docs/screenshots/final-round/transition/`: route-change frames before and after.
  - `after-gpu-*` was recorded on the hardware GPU with a per-frame log (`frames.json`). It shows 0 frames with the camera drawn off Home: Home → About via the header (230 frames logged), Back to Home (487) and the mobile menu (363).
  - The before build has no camera-state attribute, so its evidence is the frames themselves.
- `docs/screenshots/final-round/after/capture/`: `npm run screenshots` on this build.

### Not verified in this round

- **Physical phones and tablets.**
- **Other GPUs.** Discrete GPUs, Apple and mobile GPUs were not tested.
- **Screen readers.** Only automated accessibility checks ran.
- **Live enquiries.** The endpoint is still not configured. (Later: the form now sends through Resend, and `enquiry-configured.spec.js` became `enquiry.spec.js`. See `docs/ENQUIRY_EMAIL.md`.)

---

## Final review round, 20 December 2026

The final build (`dist/`, entry `assets/index-CRxk8Ezq.js`, Vite 8.4.1) was served by `vite preview` on `http://localhost:4173`. The baseline is the committed build (HEAD `a9164db`, the Phase 2 build that is live), served from `.research/final-review/build-before` on :4180 and measured on the same machine on the same day. Nothing was committed, pushed or deployed: every change is in the working tree.

### Results

| Check                                                            | Result                                                                                                                                                                                  |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint (`npm run lint`)                                          | 0 problems                                                                                                                                                                              |
| Vitest (`npm test`)                                              | **306 of 306 pass** (15 files)                                                                                                                                                          |
| Production build (`npm run build`)                               | Succeeds                                                                                                                                                                                |
| Playwright (`npm run test:e2e`, projects `chromium` and `webgl`) | **302 passed, 6 skipped, 0 failed** (308 tests in 17 files, 4.2 min). The 6 skipped tests are `enquiry-configured.spec.js`, which needs a build with an endpoint                        |
| Playwright cross-engine (`npm run test:cross`)                   | **35 passed, 1 skipped, 0 failed** (`smoke.spec.js` and `refinement.spec.js` on 3 profiles). The skip is the desktop-only accordion test on the iPhone profile                          |
| Enquiry form with a mock endpoint (`enquiry-configured.spec.js`) | **6 of 6 pass** on a separate build with `VITE_ENQUIRY_ENDPOINT=https://enquiry.mock.invalid/submit` (preview on :4181). Every request was intercepted in the browser; nothing was sent |

On the mock-endpoint build the `contact.spec.js` test that expects a disabled form fails, as intended. That build is used only for the enquiry spec; `dist/` has no endpoint.

New and extended specs:

| Spec                                   |        Tests | What it covers                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------- | -----------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `solutions-accordion.spec.js` (new)    |           31 | The clicked header stays in place on every frame and once settled (pointer and keyboard, four desktop sizes), headers near the top and bottom edges, first, middle and last rows, switching and closing, rapid clicks, a click during a wheel scroll, keyboard focus order, deep links, Back and Forward, reduced motion, phone taps never scroll, tablet unchanged |
| `founders.spec.js` (new)               |           14 | No earlier spelling on any of the 7 routes (text, ids, links, meta, JSON-LD); names, order, alt text and separate roles on Home, About and Leadership; JSON-LD `Person` entries; names on one line on phones; the old `#heena-asif-khan` and `#rahul-suresh-jadhav` links land on the right founder                                                                 |
| `enquiry-configured.spec.js` (new)     |            6 | Ready state, validation and focus, sending then success (JSON body checked, honeypot excluded, form cleared), server error and network failure keep the data and allow a retry, the honeypot blocks                                                                                                                                                                 |
| `design.spec.js` (extended)            |           36 | No decorative arrows on desktop, phone or in the mobile menu; plus/minus, select indicator and menu marks kept; buttons centred, at least 44 px; text links without icons; on a cold load only the two Latin font files are requested and the computed faces are Manrope and Inter                                                                                  |
| `navigation.spec.js` (extended)        |           20 | Home appears once (with its icon) and first in the mobile menu; `aria-current` only on the active route; logo and Home go home; Tab order; a one-row header at 768, 820, 900 and 1024 px                                                                                                                                                                            |
| `responsive.spec.js` (extended)        |          106 | Adds the Home hero first screen at 1366 × 768, 1536 × 776, 1440 × 900 and 390 × 844                                                                                                                                                                                                                                                                                 |
| `tests/cross/refinement.spec.js` (new) | 4 per engine | Accordion at 1536 × 776, Home once and current, founder names, Manrope and Inter applied                                                                                                                                                                                                                                                                            |

Vitest adds `src/three/orbPresets.test.js` (orb counts, header band, the hero's clear zones).

### Browsers, engines and viewports actually checked

Every run was headless Playwright 1.65.2 on Windows 11 (AMD Ryzen 7 4800H, 16 GB, no GPU: WebGL runs on SwiftShader). Everything is emulation. No real phone, tablet, Mac or GPU was used.

| Engine                           | Profiles                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium 159.0.8154.6            | Desktop 1440 × 900 for most specs. `responsive.spec.js`: 14 sizes from 320 × 568 to 1920 × 1080 plus landscape 844 × 390 and 667 × 375. Accordion: 1536 × 776, 1366 × 768, 1440 × 900, 1024 × 768, 1023 × 768 and 390 × 844. 200 % zoom approximated as a 720 × 450 CSS px viewport (screenshots only). WebGL forced on SwiftShader for `webgl.spec.js` and the 3D captures |
| WebKit 27.2 (Playwright build)   | iPhone 13 profile (390 × 664, 3×, touch) and desktop 1440 × 900                                                                                                                                                                                                                                                                                                             |
| Firefox 159.0 (Playwright build) | Desktop 1440 × 900                                                                                                                                                                                                                                                                                                                                                          |

### Solutions accordion: position of the Access control header

Setup: CCTV open, the Access control header scrolled to about a third of the viewport, then Access control clicked. The values are the header's top edge in CSS px from the top of the viewport, at the click and once settled (`.research/final-review/accordion-probe.mjs`; `solutions-accordion.spec.js` checks every frame).

| Viewport   | HEAD: at click → settled | Final: at click → settled | Final drift |
| ---------- | ------------------------ | ------------------------- | ----------- |
| 1536 × 776 | 258.8 → −138.1           | 258.3 → 258.1             | −0.2 px     |
| 1366 × 768 | 256.3 → −138.5           | 257.0 → 256.5             | −0.5 px     |
| 1440 × 900 | 300.8 → −95.8            | 300.8 → 300.6             | −0.2 px     |
| 1024 × 768 | 226.1 → −160.4           | 222.6 → 222.3             | −0.4 px     |

- **HEAD:** the header left the viewport upward while `scrollY` stayed at 1406 (1536 × 776). The open CCTV panel (395 px) straddled the top of the viewport as it collapsed, and Chrome's scroll anchoring chose the collapsing panel itself as its anchor, so nothing compensated. The public site measured the same as HEAD at 1536 × 776 (258.8 → −138.1).
- **Final:** the table shows the pointer runs; at 1536 × 776 the keyboard run measured the same. The spec checks pointer and keyboard at all four sizes.
- **Fix (desktop, 64 rem and wider):** rows above the clicked one close without a transition, and the scroll position is compensated in the same frame. The header is kept at least 16 px below the site header, with room for two summary lines. Residual drift is corrected until the transition ends, and the hold is released on any user input. Phones keep their behaviour: a tap never scrolls the page.
- **Captures:** `docs/screenshots/final-review/{before,after}/accordion-1536x776-access-control-pointer-{1-before,2-mid,3-settled}.png`.

### What changed

- **Typography:** Manrope Variable for headings and Inter Variable for text, Latin subsets only, preloaded, with metric-matched fallbacks. Display type no longer uses the uppercase transform. Archivo and IBM Plex Mono are removed (`docs/PHASE2_DIRECTION.md` §3).
- **Founder names:** Heena Khan and Rahul Jadhav wherever a name is rendered (Home, About, Leadership, page description, alt text, JSON-LD), from `src/content/founders.js`. Old `/leadership#…` links resolve to the new ids.
- **Navigation:** a Home link with a small house icon, once in the header and first in the mobile menu, with `aria-current` on the active route.
- **Arrows:** every decorative arrow is gone. Secondary links are underlined text links, and buttons have centred labels. The plus/minus, the select indicator and the menu and close marks stay.
- **Solutions accordion:** see above.
- **3D camera:** new finishes and lighting, poses that read the same at every width, a still-to-live hand-over followed by one entrance turn, a 3:2 hero slot, and fewer, dimmer orbs at the edges (`docs/MODEL_NOTES.md`).
- **Pages:** a shorter closing call to action (split layout), interior page heroes at 50 svh (tablet) and 60 svh (desktop), the Industries band at 21:9 on desktop, Leadership biographies capped at 36 rem, and form controls that stay readable (`color-scheme: light`).
- **Content:** unchanged apart from the founder names. An inventory diff of all rendered text, links and image sources before and after (`.research/final-review/inventory.mjs`) shows only the founder names, the old anchors (now aliases) and the replaced camera still.

### Home hero, first screen

The headline, introduction, both buttons and the camera fit on the first screen at 1366 × 768, 1536 × 776 and 1440 × 900, with the text on the left and the camera on the right. The primary button's bottom edge is at 635, 640 and 707 px respectively. At 1366 × 768 the camera slot spans 215–629 px. On a 390 × 844 phone the camera spans 68–300 px, the headline 312–436 px and the primary button 589–637 px.

### 3D camera

- **Still-to-live hand-over** at the held pose: the mean absolute difference was 0.67 of 255 levels at 1536 × 776 and 0.63 at 390 × 844. Pixels differing by more than 40 levels: 0.18 % and 0.2 %, all along edges. Files: `docs/screenshots/final-review/3d/handover/`.
- **Live captures** (`?webgl=force`, SwiftShader) at 1366 × 768, 1536 × 776, 1440 × 900, 1920 × 1080, 1024 × 768, 390 × 844, 320 × 568, 375 × 812, 430 × 932 and 844 × 390. Also captured: the statement slot at 1440 × 900 and the static stage (`?webgl=off`) at 1536 × 776 and 390 × 844. Files: `docs/screenshots/final-review/3d/`.
- **Production bundle:** no development hooks (`__iv…`).

### Performance

`npm run test:perf`: medians of 3 cold-cache runs with the profiles described under "Performance" below. HEAD values, measured the same day, are in brackets.

| Case                                          |            FCP |             LCP |           CLS |      Transferred | Requests |         TBT\* |
| --------------------------------------------- | -------------: | --------------: | ------------: | ---------------: | -------: | ------------: |
| desktop `/`                                   |   284 ms [280] |    284 ms [312] | 0.000 [0.004] | 307.7 KB [307.3] |  12 [10] |      0 ms [0] |
| desktop `/leadership`                         |   172 ms [180] |    544 ms [480] | 0.000 [0.000] | 303.9 KB [290.5] |  13 [11] |      0 ms [0] |
| mobile `/`                                    | 3264 ms [3108] |  3560 ms [3668] | 0.000 [0.001] | 303.0 KB [330.2] |  11 [10] |   60 ms [351] |
| mobile `/leadership`                          | 2660 ms [2376] |  3700 ms [3736] | 0.000 [0.001] | 303.9 KB [319.8] |  13 [12] |  214 ms [535] |
| desktop `/?intro=1&webgl=force` (SwiftShader) |   264 ms [300] | 7248 ms† [7176] | 0.000 [0.003] | 648.6 KB [645.0] |  14 [12] | 2920 ms [557] |

\* TBT approximated from long tasks after FCP. † LCP comes after the intro by design.

- **Mobile:** FCP is 156 ms (`/`) and 284 ms (`/leadership`) later than HEAD, and LCP is 108 ms and 36 ms earlier. The cause of the FCP difference was not isolated. In single-run probes on this round's code, adding the font preload improved both values: FCP 3252 → 2872 ms and LCP 4164 → 3140 ms (`.research/final-review/lcp-probe.mjs`).
- **LCP elements:** desktop `/` is the hero still (900 w), mobile `/` the phone hero still (1200 w), and `/leadership` the first founder portrait on both profiles. On HEAD the desktop `/leadership` LCP was the hero paragraph.
- **WebGL startup on SwiftShader:** bimodal for both builds, about 2.7 s or about 5 s per load, so medians of three runs are noisy. The hand-over took 4708 ms [4871] (runs 2711, 4840, 4708 [2765, 4995, 4871]). The TBT difference in the table comes from the same split: final 2920, 3282, 366 ms [502, 557, 3621]. In an interleaved A/B run on the final build (4 pairs, `.research/final-review/startup-ab.mjs`), the hand-over median was 3903 ms [5357] and TBT 3323 ms [3960]. Earlier A/B runs and the lens-reflection cost are in `docs/MODEL_NOTES.md`, "Performance".
- **WebGL chunk:** 1,065,762 B raw, 289,251 B gzip, 238,121 B Brotli [1,065,682 / 289,283 / 238,079].

### Screenshots

| Folder                                   | Content                                                                                                                                                                                                                |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/screenshots/final-review/before/`  | HEAD build: Home at 1366 × 768, 1536 × 776, 1440 × 900 and 390 × 844 (static and WebGL), About, Solutions, Industries, Leadership, Contact, the founder sections, and the accordion before, mid-transition and settled |
| `docs/screenshots/final-review/after/`   | The same views on the final build, plus the contact form states (validation, sending, success, failure; mock endpoint), Industries at 320 × 568, Home at 768 × 1024, and Home and Solutions at 200 % zoom              |
| `docs/screenshots/final-review/3d/`      | The live camera per viewport (`live-<viewport>.png`, `-slot.png` crops, `live.json`), the statement slot, the static stage, and `handover/` (still, live, diff, sequence)                                              |
| `docs/screenshots/final-review/capture/` | `npm run screenshots` on the final build: every route on desktop and mobile, WebGL views, startup frames, `retest/`                                                                                                    |

The earlier evidence in `docs/screenshots/*.png` and `docs/screenshots/phase-2/` is unchanged.

### Readiness

- **Visual readiness (client review):** the final build passes every check above in Chromium, and the cross-engine checks in WebKit and Firefox emulation. It has not been seen on a real device or a real GPU.
- **Live enquiry readiness: not ready.** The form needs `VITE_ENQUIRY_ENDPOINT` (an HTTPS endpoint that accepts the JSON `POST`), a confirmed recipient and a privacy notice (`enquiry-service`). Until then the form stays visibly disabled and says why (tested). Sending was verified only against the intercepted mock endpoint.
- **Client inputs still open** (`docs/PUBLICATION_CHECKLIST.md`): `enquiry-service`, `contact-email`, `contact-phone`, `site-domain` (`VITE_SITE_URL`), `portrait-mapping`, `camera-model-licence` and `registration-particulars`. The legal spelling of the directors' names stays in `company.registration.directors`. It is in the JS bundle but never rendered, until the registration record is verified.

### Not verified in this round

- **Real devices:** no iPhone, Android phone, tablet or Mac. WebKit and Firefox ran as Playwright builds with emulated profiles.
- **Real GPUs:** the WebGL stage's look, frame rate and startup time were seen only on SwiftShader.
- **Assistive technology:** no screen-reader session; automated checks only.
- **Live enquiries:** no real enquiry was sent (by instruction).

---

The sections below are the report of 7 December 2026, kept as written.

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
