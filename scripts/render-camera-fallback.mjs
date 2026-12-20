// Renders the pre-rendered stills of the supplied CCTV model, one set per
// camera slot (src/three/cameraStills.js), with the live stage's materials,
// lights, environment, framing and perspective.
//
// For every still variant:
//   1. measure  the app runs on a private Vite server (port 5191, its own
//               dependency cache) at the variant's reference viewport with
//               ?webgl=off; the script reads the slot box and the anchor
//               options the slot registers (DEV registry, src/three/anchors.js)
//   2. render   scripts/camera-fallback/ draws the model at the hand-over pose
//               (rest + entrance) through the stage's camera for that viewport,
//               cropped to the slot box (setViewOffset), at 2× the largest
//               output size with MSAA (supersampled)
//   3. write    the drawing buffer is read directly (not a compositor
//               screenshot) and downscaled with Lanczos to each output width
// Usage: npm run render:fallback
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { CAMERA_STILLS } from '../src/three/cameraStills.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'images');
const PORT = 5191;
const SUPERSAMPLE = 2;
const BASE = `http://localhost:${PORT}`;

const server = await createServer({
  configFile: path.join(root, 'vite.config.js'),
  root,
  // A private dependency cache: never disturbs another dev server's.
  cacheDir: path.join(root, 'node_modules', '.vite-camera-fallback'),
  logLevel: 'error',
  server: { port: PORT, strictPort: true, hmr: false },
});
await server.listen();

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** Slot box and registered anchor options at a reference viewport. */
async function measure(id, variant) {
  const { width, height } = variant.viewport;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: variant.mobile ? 3 : 1,
    ...(variant.mobile ? { isMobile: true, hasTouch: true } : {}),
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('[app]', e.message));
  await page.goto(`${BASE}/?intro=0&webgl=off`, { waitUntil: 'load' });
  await page.waitForFunction(() => !document.documentElement.dataset.intro && document.querySelector('main#main h1'), null, { timeout: 120_000 });
  await page.evaluate(async () => {
    await Promise.all([document.fonts.load('680 16px "Manrope Variable"'), document.fonts.load('400 16px "Inter Variable"')]);
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const result = await page.evaluate(
    async ({ id, focus }) => {
      const el = document.querySelector(`[data-camera-slot="${id}"]`);
      if (!el) return null;
      if (focus) {
        // Where the camera rests at this anchor: slot centre on the viewport's focus line.
        const r = el.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: 'instant' });
        await new Promise((res) => setTimeout(res, 400));
      }
      const r = el.getBoundingClientRect();
      const entry = window.__ivAnchors?.get(id);
      return {
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        options: entry ? JSON.parse(JSON.stringify(entry.options)) : null,
      };
    },
    { id, focus: Boolean(variant.focus) },
  );
  await context.close();
  if (!result) throw new Error(`slot ${id} not found at ${width}x${height}`);
  if (!result.options) throw new Error(`slot ${id}: anchor options unavailable (DEV registry missing)`);
  return result;
}

/** Renders the still at the size of the largest output, supersampled. */
async function render(job, { width, height }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[harness]', e.message));
  await page.addInitScript((j) => {
    window.__job = j;
  }, job);
  await page.goto(`${BASE}/scripts/camera-fallback/index.html`, { waitUntil: 'load' });
  const ready = await page.waitForFunction(() => window.__ready, null, { timeout: 300_000 }).then((h) => h.jsonValue());
  const dataUrl = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  await page.close();
  return { png: Buffer.from(dataUrl.split(',')[1], 'base64'), ready };
}

try {
  for (const [id, still] of Object.entries(CAMERA_STILLS)) {
    for (const variant of [...(still.sources || []), still.default]) {
      const { rect, options } = await measure(id, variant);
      const largest = variant.files[variant.files.length - 1];
      const { png, ready } = await render({ viewport: variant.viewport, rect, options, mobile: Boolean(variant.mobile), dpr: SUPERSAMPLE }, largest);
      const p = ready.placement;
      console.log(
        `${id}${variant.mobile ? ' (phone)' : ''}: ${variant.viewport.width}x${variant.viewport.height}, slot ${rect.width.toFixed(1)}x${rect.height.toFixed(1)} at ${rect.left.toFixed(1)},${rect.top.toFixed(1)}; ` +
          `rendered ${ready.width}x${ready.height}; pose yaw ${p.yaw.toFixed(3)} (view ${p.view.toFixed(3)}) pitch ${p.pitch.toFixed(3)}, scale ${p.s.toFixed(3)}`,
      );
      for (const f of variant.files) {
        const target = path.join(outDir, f.file);
        await sharp(png).resize(f.width, f.height, { kernel: 'lanczos3', fit: 'fill' }).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(target);
        console.log('  wrote', path.relative(root, target), `${f.width}x${f.height}`);
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
