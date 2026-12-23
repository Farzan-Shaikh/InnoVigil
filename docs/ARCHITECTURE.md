# InnoVigil website — architecture, interfaces and file ownership

Stack: React 19 (JSX) · Vite 8 · Tailwind CSS 4 (CSS-first `@theme`) · React Router 7 · GSAP 3 + ScrollTrigger · Lenis · three.js r187 · React Three Fiber 9 · Drei 10 · Playwright · Vitest.

JavaScript only. No `.ts`/`.tsx` application files.

## Directory map and ownership

Ownership prevents two agents editing the same file in parallel. The orchestrator integrates.

| Path                                                                                                                                  | Owner (agent)                      | Purpose                                             |
| ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------- |
| `src/styles/tokens.css`, `src/styles/index.css`, `src/design/tokens.js`                                                               | 1 Creative Director (orchestrator) | Colour, type, spacing and motion tokens             |
| `src/brand/**`, `src/components/brand/**`, `public/brand/**`, `public/favicon.svg`, `docs/BRAND.md`                                   | 2 Brand Identity                   | Emblem geometry, SVG logo variants, favicon         |
| `src/components/motion/**`, `src/lib/motion.js`, `src/lib/binary.js`                                                                  | 3 Motion (orchestrator)            | BinaryReveal, reveals, Lenis, transitions           |
| `src/three/**`, `scripts/render-camera-fallback.mjs`, `docs/MODEL_NOTES.md`                                                           | 4 WebGL (orchestrator)             | Shared canvas, orbs, CCTV rig, 3D emblem            |
| `src/App.jsx`, `src/main.jsx`, `src/pages/**`, `src/components/layout/**`, `src/components/ui/**`, `src/hooks/**`, `src/lib/store.js` | 5 Frontend (orchestrator)          | Routing, layout, pages, shared UI                   |
| `src/content/**`, `scripts/optimize-images.mjs`, `public/images/leadership/**`, `docs/PUBLICATION_CHECKLIST.md`, `public/robots.txt`  | 6 Content & SEO                    | Structured content, SEO metadata, image derivatives |
| `tests/**`, `playwright.config.js`, `docs/QA_REPORT.md`                                                                               | 7 QA                               | Browser tests, screenshots, defect reports          |

Original client assets in `references/` are read-only. Never modify or move them.

## Design tokens (source of truth: `src/styles/tokens.css`)

| Token                | Value     | Use                                                  |
| -------------------- | --------- | ---------------------------------------------------- |
| `--color-charcoal`   | `#232421` | Primary dark surface                                 |
| `--color-ink-900`    | `#191A18` | Secondary dark surface                               |
| `--color-ink-950`    | `#111210` | Deep background, footer                              |
| `--color-paper`      | `#F5F5F2` | Light surface, primary text on dark                  |
| `--color-fog`        | `#A5A5A0` | Secondary text                                       |
| `--color-signal`     | `#E50920` | Industrial red: binary digits, scan, cursor, accents |
| `--color-gold`       | `#CBA44D` | Brand gold, used sparingly                           |
| `--color-brand-navy` | `#13306F` | Heritage blue from the original logo, rarely used    |

Type: display = Archivo variable (wght 500–600, wdth 96–108, uppercase, tight tracking); body = Archivo 400; technical labels = IBM Plex Mono 400/500 uppercase with wide tracking. Both are SIL OFL fonts, self-hosted through Fontsource.

## Content interfaces (`src/content/*.js`)

All page copy and business data live here. Components never hard-code business facts.

```js
// company.js
export const company = {
  legalName, shortName, displayName, tagline, positioning: [string],
  introduction: string,            // from profile §1, without unverified scope claims
  registeredOffice: { lines: [string], mapUrl: string },
  registration: { cin, incorporationDate, directors: [string], verified: false },
  contact: { email: null | string, phone: null | string, website: null | string },
  mission: string, vision: string,
  coreValues: [{ id, title, description }],
  whyInnoVigil: [{ id, title, description }],
};

// solutions.js
export const solutions = [{ id, index: '01', title, summary, offerings: [string], applications: [string], schematic: id }];

// services.js
export const services = [{ id, index: '01', title, description, phase: 'consult'|'design'|'deliver'|'support' }];

// industries.js
export const industries = [{ id, index: '01', title, applications: string, description, relevantSolutions: [solutionId] }];

// leadership.js
export const leaders = [{
  id, name, nameLines: [string], role, focus: [string], bio: [string],
  portrait: { base: '/images/leadership/founder-portrait-0X', width, height, alt, objectPosition, mobileObjectPosition },
  mappingConfirmed: false,
}];

// seo.js
export const seo = { siteName, defaultTitle, titleTemplate, defaultDescription, routes: { '/': { title, description }, ... } };

// publication.js
export const publication = { flags: { showRegistrationParticulars: false }, checklist: [{ id, area, item, status }] };
```

Page display copy (headline line breaks, section titles) lives in `src/content/pages.js`.

## Runtime architecture

- **Enquiry form.** `EnquiryForm.jsx` posts to the Vercel function `api/enquiry.js`, which emails the enquiry through Resend. Validation is shared (`src/lib/enquiry.js`). See `docs/ENQUIRY_EMAIL.md`.
- **One WebGL context.** A fixed, full-viewport `<Canvas>` (`src/three/Stage.jsx`) sits behind all content and hosts the orbs, the CCTV camera and the 3D emblem. It never receives pointer events.
- **Capability decision** (`src/three/StageHost.jsx`, `src/lib/device.js`): after the first paint the host probes WebGL. Hardware WebGL → the stage chunk and the camera model are requested in parallel. No WebGL, a software rasteriser (SwiftShader, llvmpipe), a context loss or any render error → `src/three/StaticStage.jsx` (still CSS orbs) and `html[data-stage-mode="static"]`, which also turns off the frosted blur. Text never waits for WebGL.
- **DOM anchors.** Elements register with `useStageAnchor(id, ref, options)` (`src/three/anchors.js`). The camera and emblem read the anchor boxes every frame, convert them to world space and scale the object's bounding sphere to `fill` × the box, so framing follows the CSS layout at every breakpoint. Anchors can carry `mobile` overrides (pose, fill). On the home page the camera blends between the hero and statement anchors with scroll; anchors more than 1.7 viewport heights apart cut instead of travelling.
- **Section contract** (`src/components/ui/Section.jsx`): `data-theme` (`dark` | `light`) drives the header colour and themed text tokens; `data-orbs` names the orb layout preset (`src/three/orbPresets.js`); opaque `ink` sections set `data-stage-cover`, which pauses the frame loop while they fill the viewport.
- **Startup sequence** (`src/components/loader/StartupSequence.jsx`): once per session. Waits for fonts, the first routed page, the stage decision and the camera model, with a 1.9 s choreography minimum and a 3.5 s cap, then encodes the title back to binary and hands over. The 3D emblem is used when the stage is ready within 0.48–0.88 s, otherwise the flat emblem.
- **Route transitions** (`src/components/motion/PageTransition.jsx`): a charcoal panel wipes up, the destination name decodes, the route changes underneath, and the panel wipes away once the new page reports ready (`signalPageReady`). Hero headlines wait for `usePageLive()` so they never animate under an overlay.
- **Metadata** (`src/components/layout/Seo.jsx`): updates the single set of tags shipped in `index.html` per route.
- **Motion and accessibility.** Lenis drives smooth wheel scrolling and feeds ScrollTrigger. Reduced motion disables Lenis, binary scrambling, the camera sweep and orb motion, and shortens the startup sequence. The custom cursor was removed in the final round: the site uses native cursors.

## Themed text tokens

Small text must reach 4.5:1. `--color-steel` and `--signal-text` change under `[data-theme='light']` (`src/styles/index.css`): steel is `#8F908B` on dark and `#5A5B56` on light; small red labels use `#FF4D57` on dark and `#B8061A` on light. `#E50920` is kept for large type and graphics. Use `text-signal-ui` for small red text and hover states.

## Z-index layers

| Layer            | z-index |
| ---------------- | ------- |
| WebGL stage      | 0       |
| Page content     | 1       |
| Scroll indicator | 30      |
| Mobile menu      | 39      |
| Header           | 40      |
| Route transition | 80      |
| Cursor           | 90      |
| Startup sequence | 100     |
