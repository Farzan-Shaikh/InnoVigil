// Renders a transparent still of the supplied CCTV model for the no-WebGL
// fallback, with the live stage's materials, lights and environment.
// Supersampled: the harness draws a 1600 px canvas at pixel ratio 2 (3200 px),
// the pixels are read straight from the drawing buffer and downscaled with
// Lanczos, so edges stay crisp on 3× phones.
// Writes public/images/camera-fallback-1600.webp and -800.webp, plus the
// Phase 1 names camera-fallback.webp (1200) and camera-fallback-600.webp for
// the srcset currently in src/components/home/CameraSlot.jsx.
// Usage: npm run render:fallback
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const harness = path.join(root, 'scripts', 'camera-fallback');
const outDir = path.join(root, 'public', 'images');
const CSS_SIZE = 1600;
const SUPERSAMPLE = 2;
// The model's bounds fill this share of the square (matches fill ≈ 0.92 live).
const FIT = 0.92;
const OUTPUTS = [
  { file: 'camera-fallback-1600.webp', size: 1600 },
  { file: 'camera-fallback-800.webp', size: 800 },
  { file: 'camera-fallback.webp', size: 1200 },
  { file: 'camera-fallback-600.webp', size: 600 },
];

const server = await createServer({
  configFile: false,
  root: harness,
  publicDir: path.join(root, 'public'),
  plugins: [react()],
  logLevel: 'error',
  server: { port: 5191, strictPort: true, fs: { allow: [root] } },
});
await server.listen();

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: CSS_SIZE, height: CSS_SIZE }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[page]', e.message));
  await page.goto(`http://localhost:5191/?dpr=${SUPERSAMPLE}`, { waitUntil: 'networkidle' });
  const ready = await page.waitForFunction(() => window.__ready, null, { timeout: 180000 }).then((h) => h.jsonValue());
  console.log('rendered', `${ready.width} x ${ready.height}`);
  // Exact drawing-buffer pixels (un-premultiplied RGBA), not a compositor screenshot.
  const dataUrl = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  const png = Buffer.from(dataUrl.split(',')[1], 'base64');
  // Trim transparent margins, then pad to a square so the still centres like the 3D anchor.
  const trimmed = await sharp(png).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const side = Math.round(Math.max(trimmed.info.width, trimmed.info.height) / FIT);
  const square = await sharp({ create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: trimmed.data, gravity: 'centre' }])
    .png()
    .toBuffer();
  for (const { file, size } of OUTPUTS) {
    const target = path.join(outDir, file);
    await sharp(square).resize(size, size, { kernel: 'lanczos3' }).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(target);
    console.log('wrote', path.relative(root, target), `${size} px`);
  }
} finally {
  await browser.close();
  await server.close();
}
