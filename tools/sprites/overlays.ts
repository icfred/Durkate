import { palette } from './palette.js';

import type { Rarity } from './types.js';

/**
 * Halo overlay drawn behind the character. Common returns null (no halo).
 * Rare = thin gold sunburst rays. Epic = denser layered gold rays with
 * alternating crimson highlights.
 */
export function haloSvg(rarity: Rarity, size: number): Buffer | null {
  if (rarity === 'common') return null;
  return Buffer.from(haloFor(rarity, size));
}

/**
 * Frame overlay drawn on top of the character. Common returns null.
 * Rare = two upper-corner lubok medallions. Epic = full four-corner
 * cartouche with edge ornaments.
 */
export function frameSvg(rarity: Rarity, size: number): Buffer | null {
  if (rarity === 'common') return null;
  return Buffer.from(frameFor(rarity, size));
}

/** Pixel unit scaled to canvas — keeps strokes proportional across sizes. */
const unit = (size: number): number => size / 128;

function haloFor(rarity: Rarity, size: number): string {
  const u = unit(size);
  const cx = size / 2;
  const headY = size * 0.34;
  const inner = size * 0.18;
  const outer = rarity === 'epic' ? size * 0.42 : size * 0.34;
  const rayCount = rarity === 'epic' ? 36 : 24;

  const rays: string[] = [];
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2 - Math.PI / 2;
    const sweep = Math.cos(angle);
    if (sweep < -0.2) continue;

    const lengthJitter = 0.85 + ((i * 13) % 7) / 30;
    const thisOuter = outer * lengthJitter;

    const x1 = cx + Math.cos(angle) * inner;
    const y1 = headY + Math.sin(angle) * inner;
    const x2 = cx + Math.cos(angle) * thisOuter;
    const y2 = headY + Math.sin(angle) * thisOuter;

    const isHighlight = rarity === 'epic' && i % 4 === 0;
    const color = isHighlight ? palette.stampRedDark : palette.ochre;
    const widthPx = isHighlight ? 2.2 * u : (rarity === 'epic' ? 1.4 * u : 1.2 * u);

    rays.push(
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${widthPx.toFixed(2)}" stroke-linecap="round" />`,
    );
  }

  const discOpacity = rarity === 'epic' ? 0.32 : 0.22;

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <circle cx="${cx}" cy="${headY}" r="${(inner * 1.05).toFixed(1)}" fill="${palette.ochreLight}" opacity="${discOpacity}" />
  ${rays.join('\n  ')}
</svg>`.trim();
}

function frameFor(rarity: Rarity, size: number): string {
  const u = unit(size);
  const m = Math.max(2, Math.round(size * 0.05));
  const cornerSize = Math.round(size * 0.18);

  const corners: string[] = [
    cornerOrnament(m, m, cornerSize, 'tl', u),
    cornerOrnament(size - m - cornerSize, m, cornerSize, 'tr', u),
  ];

  if (rarity === 'epic') {
    corners.push(cornerOrnament(m, size - m - cornerSize, cornerSize, 'bl', u));
    corners.push(cornerOrnament(size - m - cornerSize, size - m - cornerSize, cornerSize, 'br', u));
  }

  const border = rarity === 'epic'
    ? `<rect x="${m + u}" y="${m + u}" width="${size - 2 * m - 2 * u}" height="${size - 2 * m - 2 * u}" fill="none" stroke="${palette.ochreDark}" stroke-width="${u.toFixed(2)}" stroke-dasharray="${(2 * u).toFixed(1)} ${(2 * u).toFixed(1)}" opacity="0.75" />`
    : '';

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${border}
  ${corners.join('\n  ')}
</svg>`.trim();
}

function cornerOrnament(
  x: number,
  y: number,
  s: number,
  quadrant: 'tl' | 'tr' | 'bl' | 'br',
  u: number,
): string {
  const rotation = { tl: 0, tr: 90, br: 180, bl: 270 }[quadrant];
  const stem = `M ${s * 0.15} ${s * 0.85} Q ${s * 0.35} ${s * 0.55} ${s * 0.65} ${s * 0.5}`;
  const petalR = s * 0.12;

  return `
  <g transform="translate(${x} ${y}) rotate(${rotation} ${s / 2} ${s / 2})">
    <path d="${stem}" stroke="${palette.ochreDark}" stroke-width="${(1.4 * u).toFixed(2)}" fill="none" stroke-linecap="round" />
    <circle cx="${s * 0.65}" cy="${s * 0.5}" r="${petalR.toFixed(1)}" fill="${palette.stampRed}" stroke="${palette.ochreDark}" stroke-width="${(1 * u).toFixed(2)}" />
    <circle cx="${s * 0.65}" cy="${s * 0.5}" r="${(petalR * 0.4).toFixed(1)}" fill="${palette.ochreLight}" />
    <circle cx="${s * 0.3}" cy="${s * 0.7}" r="${(petalR * 0.5).toFixed(1)}" fill="${palette.approveGreen}" opacity="0.85" />
  </g>`.trim();
}
