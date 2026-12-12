// Generates responsive derivatives of the founder portraits.
//
//   npm run images
//
// Sources in references/ are read-only client originals and are never modified.
// Outputs keep full colour; the monochrome treatment is applied in CSS so it
// stays reversible.

import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'references');
const outDir = path.join(root, 'public', 'images', 'leadership');

const PORTRAITS = ['founder-portrait-01', 'founder-portrait-02'];
// Must match `portraitWidths` in src/content/leadership.js. A target wider than
// the source is written at the source width (never upscaled) under the same
// file name, so the srcset in the page stays uniform.
const WIDTHS = [480, 800, 1200];
const AVIF = { quality: 55, effort: 6 };
const WEBP = { quality: 78, effort: 6 };
const PLACEHOLDER_WIDTH = 24;

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

async function write(pipeline, file) {
  const info = await pipeline.toFile(file);
  const { size } = await stat(file);
  return { file: path.relative(root, file).replaceAll('\\', '/'), width: info.width, height: info.height, size };
}

async function run() {
  // Guard: client originals in references/ are read-only.
  if (!path.relative(sourceDir, outDir).startsWith('..')) {
    throw new Error('Output directory must not be inside references/.');
  }
  await mkdir(outDir, { recursive: true });

  const results = [];
  for (const name of PORTRAITS) {
    const input = path.join(sourceDir, `${name}.webp`);
    const { width: sourceWidth, height: sourceHeight } = await sharp(input).metadata();

    for (const target of WIDTHS) {
      const width = Math.min(target, sourceWidth);
      const resized = sharp(input).resize({ width, withoutEnlargement: true });
      results.push(await write(resized.clone().avif(AVIF), path.join(outDir, `${name}-${target}.avif`)));
      results.push(await write(resized.clone().webp(WEBP), path.join(outDir, `${name}-${target}.webp`)));
    }

    const placeholder = sharp(input).resize({ width: PLACEHOLDER_WIDTH }).blur(1.2).webp({ quality: 50 });
    results.push(await write(placeholder, path.join(outDir, `${name}-placeholder.webp`)));

    console.log(`${name}: source ${sourceWidth}x${sourceHeight}`);
  }

  for (const r of results) {
    console.log(`  ${r.file.padEnd(62)} ${`${r.width}x${r.height}`.padEnd(10)} ${kb(r.size)}`);
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
