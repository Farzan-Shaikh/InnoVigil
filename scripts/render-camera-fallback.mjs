// Renders a transparent still of the supplied CCTV model for the no-WebGL
// fallback: public/images/camera-fallback.webp (+ a 600px variant).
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
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[page]', e.message));
  await page.goto('http://localhost:5191/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  const png = await page.locator('canvas').screenshot({ omitBackground: true });
  // Trim transparent margins, then pad to a square so the still centres like the 3D anchor.
  const trimmed = await sharp(png).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const side = Math.round(Math.max(trimmed.info.width, trimmed.info.height) / 0.9);
  const square = await sharp({ create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: trimmed.data, gravity: 'centre' }])
    .png()
    .toBuffer();
  for (const size of [600, 1200]) {
    const file = path.join(outDir, size === 1200 ? 'camera-fallback.webp' : `camera-fallback-${size}.webp`);
    await sharp(square).resize(size, size).webp({ quality: 82, alphaQuality: 90 }).toFile(file);
    console.log('wrote', path.relative(root, file));
  }
} finally {
  await browser.close();
  await server.close();
}
