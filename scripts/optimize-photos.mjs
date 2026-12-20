// Generates responsive derivatives of the site photographs.
//
//   npm run photos              every photograph in the manifest
//   npm run photos -- <id> ...  only the listed manifest ids
//
// The manifest (src/content/photography.js) is the source of truth. Each entry
// needs a master at assets/photography/<id>.jpg whose dimensions match the
// entry's width and height. For every width in `photoWidths` that does not
// exceed the master width, the script writes `${base}-${w}.avif` and
// `${base}-${w}.webp` under public/. Masters are never upscaled.
//
// Budget: the 1600 px AVIF of every photograph must stay at or under 300 KB.
// Quality is lowered per photograph only when needed to meet it (see below).
// The script exits with an error when a file stays over budget, a master is
// missing or its size disagrees with the manifest, so a bad manifest entry
// cannot reach the site unnoticed.

import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const masterDir = path.join(root, 'assets', 'photography');
const outDir = path.join(root, 'public', 'images', 'photos');

const AVIF = { quality: 58, effort: 6, chromaSubsampling: '4:2:0' };
const WEBP = { quality: 80, effort: 5, smartSubsample: true };
const BUDGET = { width: 1600, bytes: 300 * 1024 };
// Grainy or highly textured photographs can exceed the budget at the default
// quality. Their AVIF quality steps down (WebP follows by the same amount) until
// the 1600 px AVIF fits, but never below the floor.
const QUALITY_STEP = 3;
const AVIF_FLOOR = 46;

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

async function write(pipeline, file) {
  const info = await pipeline.toFile(file);
  const { size } = await stat(file);
  return { file: path.relative(root, file).replaceAll('\\', '/'), width: info.width, height: info.height, size };
}

async function run() {
  const { photos, photoWidths } = await import(pathToFileURL(path.join(root, 'src', 'content', 'photography.js')).href);
  const only = new Set(process.argv.slice(2));
  const unknown = [...only].filter((id) => !photos[id]);
  if (unknown.length) throw new Error(`Not in the manifest: ${unknown.join(', ')}`);

  await mkdir(outDir, { recursive: true });
  const problems = [];
  const expected = new Set();

  for (const [id, photo] of Object.entries(photos)) {
    const base = `/images/photos/${id}`;
    if (photo.base !== base) problems.push(`${id}: base must be ${base}`);
    const master = path.join(masterDir, `${id}.jpg`);
    let meta;
    try {
      meta = await sharp(master).metadata();
    } catch {
      problems.push(`${id}: master missing (${path.relative(root, master)})`);
      continue;
    }
    if (meta.width !== photo.width || meta.height !== photo.height) {
      problems.push(`${id}: manifest says ${photo.width}x${photo.height}, master is ${meta.width}x${meta.height}`);
    }

    // Widths the page will request (see src/components/ui/Photo.jsx): the contract
    // widths up to the master width, plus the entry's `wideWidths` (full-bleed
    // photographs). If the master is narrower than every width, the smallest name
    // holds the master width.
    const fitting = photoWidths.filter((w) => w <= meta.width);
    const contract = fitting.length ? fitting : [Math.min(...photoWidths)];
    const targets = [...contract, ...(photo.wideWidths || []).filter((w) => w <= meta.width && w > contract[contract.length - 1])];
    for (const w of targets) {
      expected.add(`${id}-${w}.avif`);
      expected.add(`${id}-${w}.webp`);
    }
    if (only.size && !only.has(id)) continue;

    const resized = (target) =>
      sharp(master).resize({ width: Math.min(target, meta.width), withoutEnlargement: true, kernel: 'lanczos3' });

    // Find the AVIF quality that keeps the budget width within budget.
    let avifQuality = AVIF.quality;
    if (targets.includes(BUDGET.width)) {
      for (;;) {
        const size = (await resized(BUDGET.width).avif({ ...AVIF, quality: avifQuality }).toBuffer()).length;
        if (size <= BUDGET.bytes) break;
        if (avifQuality - QUALITY_STEP < AVIF_FLOOR) {
          problems.push(`${id}: ${BUDGET.width} px AVIF is ${kb(size)} at quality ${avifQuality}, over the ${kb(BUDGET.bytes)} budget`);
          break;
        }
        avifQuality -= QUALITY_STEP;
      }
    }
    const webpQuality = WEBP.quality - (AVIF.quality - avifQuality);

    const results = [];
    for (const target of targets) {
      const [avif, webp] = await Promise.all([
        write(resized(target).avif({ ...AVIF, quality: avifQuality }), path.join(outDir, `${id}-${target}.avif`)),
        write(resized(target).webp({ ...WEBP, quality: webpQuality }), path.join(outDir, `${id}-${target}.webp`)),
      ]);
      results.push(avif, webp);
    }

    const lowered = avifQuality === AVIF.quality ? '' : `, quality lowered to AVIF ${avifQuality} / WebP ${webpQuality} for the budget`;
    console.log(`${id}: master ${meta.width}x${meta.height}${lowered}`);
    for (const r of results) console.log(`  ${r.file.padEnd(58)} ${`${r.width}x${r.height}`.padEnd(10)} ${kb(r.size)}`);
  }

  // Files left over from removed or renamed photographs are reported, not deleted.
  const stale = (await readdir(outDir)).filter((f) => /\.(avif|webp)$/.test(f) && !expected.has(f));
  if (stale.length) console.warn(`\nNot referenced by the manifest (remove if unused):\n  ${stale.join('\n  ')}`);

  if (problems.length) {
    console.error(`\n${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
    process.exitCode = 1;
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
