/**
 * Generates a synthetic flat-bg character PNG for smoke-testing the
 * compose pipeline without needing real RD output. Run once, then
 * `pnpm sprites:compose` will pick up the fixture and produce three
 * rarity variants.
 *
 * Run with: pnpm tsx tools/sprites/_test-fixture.ts
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { palette } from './palette.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.resolve(__dirname, '../../design-system/sprites/raw-characters');

const SIZE = 64;
const FLAT_BG = '#777777';

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
  <rect width="${SIZE}" height="${SIZE}" fill="${FLAT_BG}" />
  <!-- crude babushka stand-in: head + body silhouette to test framing -->
  <ellipse cx="32" cy="22" rx="9" ry="10" fill="${palette.paper100}" stroke="${palette.ink90}" stroke-width="1.2" />
  <path d="M 22 24 Q 32 14 42 24 L 42 16 Q 32 8 22 16 Z" fill="${palette.stampRed}" stroke="${palette.ink90}" stroke-width="1" />
  <ellipse cx="29" cy="22" rx="0.9" ry="1.2" fill="${palette.ink90}" />
  <ellipse cx="35" cy="22" rx="0.9" ry="1.2" fill="${palette.ink90}" />
  <path d="M 18 50 Q 32 28 46 50 L 46 56 L 18 56 Z" fill="${palette.rust}" stroke="${palette.ink90}" stroke-width="1.2" />
  <line x1="32" y1="32" x2="32" y2="50" stroke="${palette.ink90}" stroke-width="0.8" />
</svg>
`.trim();

async function main(): Promise<void> {
  await fs.mkdir(RAW_DIR, { recursive: true });
  const out = path.join(RAW_DIR, 'fixture-babushka.png');
  await sharp(Buffer.from(svg)).png().toFile(out);
  console.log(`Wrote fixture: ${out}`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
