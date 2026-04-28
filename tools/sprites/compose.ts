/**
 * Composite avatar pipeline: takes raw character PNGs from
 * design-system/sprites/raw-characters/ and emits three rarity variants
 * (common, rare, epic) into packages/client/public/sprites/ as
 * av_<id>_<rarity>.png at 128×128.
 *
 * Steps per character per rarity:
 *   1. Flood-fill remove the flat solid background from the raw RD output.
 *   2. Compose: bg field → halo (rare/epic) → character → frame (rare/epic).
 *
 * Run with: pnpm sprites:compose
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { backgroundSvg } from './backgrounds.js';
import { frameSvg, haloSvg } from './overlays.js';
import { RARITIES } from './types.js';

import type { Rarity } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const RAW_DIR = path.join(ROOT, 'design-system/sprites/raw-characters');
const OUT_DIR = path.join(ROOT, 'packages/client/public/sprites');

const FINAL_SIZE = 256;
const BG_TOLERANCE = 35;

async function main(): Promise<void> {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  const all = await fs.readdir(RAW_DIR);
  const files = all.filter((f) => f.toLowerCase().endsWith('.png'));

  if (files.length === 0) {
    console.log(`No character PNGs found in ${RAW_DIR}`);
    console.log('Drop your RD outputs there (named like babushka.png, cossack.png, etc.) and rerun.');
    return;
  }

  console.log(`Found ${files.length} character file(s). Composing ${files.length * RARITIES.length} avatars at ${FINAL_SIZE}×${FINAL_SIZE}…\n`);

  for (const file of files) {
    const baseId = path.basename(file, path.extname(file));
    const inputPath = path.join(RAW_DIR, file);

    const charBuffer = await fs.readFile(inputPath);
    const trimmed = await prepareCharacter(charBuffer);

    for (const rarity of RARITIES) {
      const outBuffer = await composeAvatar(trimmed, rarity);
      const outName = `av_${baseId}_${rarity}.png`;
      const outPath = path.join(OUT_DIR, outName);
      await fs.writeFile(outPath, outBuffer);
      console.log(`  ✓ ${outName}`);
    }
  }

  console.log('\nDone. Composites written to packages/client/public/sprites/');
  console.log('Next: add new entries to packages/shared/src/cosmetics/catalogue.ts.');
}

/**
 * Normalize a raw RD output into a consistently-framed character buffer:
 *   1. Flood-fill remove the flat background.
 *   2. Trim transparent edges to get a tight bounding box.
 *   3. Aspect-aware scale so width AND height fit consistent target bounds —
 *      figures end up at a uniform size regardless of input variance.
 */
async function prepareCharacter(input: Buffer): Promise<Buffer> {
  const cleaned = await removeFlatBackground(input);
  const trimmed = await sharp(cleaned).trim().toBuffer();
  const meta = await sharp(trimmed).metadata();
  const w = meta.width ?? FINAL_SIZE;
  const h = meta.height ?? FINAL_SIZE;

  // Width target is slightly tighter than height target so shoulder spans
  // dominate the final size — keeps cross-character consistency.
  const targetW = Math.round(FINAL_SIZE * 0.72);
  const targetH = Math.round(FINAL_SIZE * 0.82);
  const scale = Math.min(targetW / w, targetH / h);
  const newW = Math.max(1, Math.round(w * scale));
  const newH = Math.max(1, Math.round(h * scale));

  return sharp(trimmed)
    .resize(newW, newH, { kernel: 'nearest' })
    .toBuffer();
}

async function composeAvatar(charBuffer: Buffer, rarity: Rarity): Promise<Buffer> {
  const bg = backgroundSvg(rarity, FINAL_SIZE);
  const halo = haloSvg(rarity, FINAL_SIZE);
  const frame = frameSvg(rarity, FINAL_SIZE);

  // Anchor horizontally on the shoulder line (widest row in the lower
  // portion). Anchor vertically on a fixed Y so every character's head
  // sits at the same canvas position regardless of figure height.
  const shoulderMid = await findShoulderMidpoint(charBuffer);
  const left = Math.round(FINAL_SIZE / 2 - shoulderMid);
  const top = Math.round(FINAL_SIZE * 0.10);

  const layers: sharp.OverlayOptions[] = [];
  if (halo) layers.push({ input: halo, top: 0, left: 0 });
  layers.push({ input: charBuffer, top, left });
  if (frame) layers.push({ input: frame, top: 0, left: 0 });

  return sharp(bg).composite(layers).png().toBuffer();
}

/**
 * Find the X coordinate of the shoulder-line midpoint within a trimmed
 * character buffer. Shoulders are assumed to be the widest row in the
 * lower 60% of the figure. Falls back to image center if no opaque
 * pixels are found.
 */
async function findShoulderMidpoint(input: Buffer): Promise<number> {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  let widestSpan = 0;
  let widestMid = width / 2;

  const startY = Math.floor(height * 0.4);
  for (let y = startY; y < height; y++) {
    let xMin = -1;
    let xMax = -1;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels + 3;
      const alpha = data[i] ?? 0;
      if (alpha > 16) {
        if (xMin === -1) xMin = x;
        xMax = x;
      }
    }
    if (xMin !== -1 && xMax !== -1) {
      const span = xMax - xMin;
      if (span > widestSpan) {
        widestSpan = span;
        widestMid = (xMin + xMax) / 2;
      }
    }
  }

  return widestMid;
}

/**
 * Sample the four corners of the input to derive the background color, then
 * make every pixel within tolerance of any corner color transparent.
 * Works on RD outputs generated with a flat solid background as instructed.
 */
async function removeFlatBackground(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  if (channels < 3) return input;

  const sample = (cx: number, cy: number): { r: number; g: number; b: number } => {
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        const x = Math.min(width - 1, cx + dx);
        const y = Math.min(height - 1, cy + dy);
        const i = (y * width + x) * channels;
        r += data[i] ?? 0;
        g += data[i + 1] ?? 0;
        b += data[i + 2] ?? 0;
        n++;
      }
    }
    return { r: r / n, g: g / n, b: b / n };
  };

  const corners = [
    sample(0, 0),
    sample(width - 3, 0),
    sample(0, height - 3),
    sample(width - 3, height - 3),
  ];

  const out = Buffer.from(data);
  const tol2 = BG_TOLERANCE * BG_TOLERANCE;

  for (let i = 0; i < out.length; i += channels) {
    const r = out[i] ?? 0;
    const g = out[i + 1] ?? 0;
    const b = out[i + 2] ?? 0;
    for (const c of corners) {
      const dr = r - c.r;
      const dg = g - c.g;
      const db = b - c.b;
      if (dr * dr + dg * dg + db * db < tol2) {
        out[i + 3] = 0;
        break;
      }
    }
  }

  return sharp(out, { raw: { width, height, channels } }).png().toBuffer();
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
