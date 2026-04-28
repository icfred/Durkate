import { palette } from './palette.js';

import type { Rarity } from './types.js';

/**
 * Per-rarity background tile as an SVG buffer at the requested size.
 * Common = plain warm parchment. Rare = parchment + faint radial sepia
 * wash. Epic = parchment + radial wash + scattered gold flecks + soft
 * crimson corner glow.
 */
export function backgroundSvg(rarity: Rarity, size: number): Buffer {
  return Buffer.from(svgFor(rarity, size));
}

function svgFor(rarity: Rarity, size: number): string {
  const cx = size / 2;
  const cy = size / 2;

  if (rarity === 'common') {
    return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${palette.paper90}" />
  ${grain(size, 0.1)}
</svg>`.trim();
  }

  if (rarity === 'rare') {
    return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="rareWash" cx="50%" cy="50%" r="60%">
      <stop offset="0%" stop-color="${palette.paper100}" />
      <stop offset="60%" stop-color="${palette.paper90}" />
      <stop offset="100%" stop-color="${palette.paper80}" />
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#rareWash)" />
  ${grain(size, 0.12)}
</svg>`.trim();
  }

  // Epic — radial wash + corner crimson glow + gold flecks
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="epicWash" cx="50%" cy="50%" r="65%">
      <stop offset="0%" stop-color="${palette.paper100}" />
      <stop offset="55%" stop-color="${palette.paper90}" />
      <stop offset="100%" stop-color="${palette.paper70}" />
    </radialGradient>
    <radialGradient id="cornerGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${palette.stampRedDark}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${palette.stampRedDark}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#epicWash)" />
  <rect width="${size}" height="${size}" fill="url(#cornerGlow)" />
  ${goldFlecks(cx, cy, size)}
  ${grain(size, 0.14)}
</svg>`.trim();
}

/** Sparse gold flecks scattered with a deterministic pseudo-random pattern. */
function goldFlecks(cx: number, cy: number, size: number): string {
  const u = size / 128;
  const flecks: string[] = [];
  for (let i = 0; i < 18; i++) {
    const angle = (i * 137.5) * (Math.PI / 180);
    const radius = ((i * 7) % (size * 0.4)) + size * 0.08;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const r = ((i % 3) === 0 ? 1.4 : 0.9) * u;
    flecks.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${palette.ochre}" opacity="0.55" />`,
    );
  }
  return flecks.join('\n  ');
}

/** Subtle film-grain noise overlay. Sharp will rasterize the SVG turbulence. */
function grain(size: number, opacity: number): string {
  return `
  <filter id="g${size}-${Math.round(opacity * 100)}">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${opacity} 0" />
  </filter>
  <rect width="${size}" height="${size}" filter="url(#g${size}-${Math.round(opacity * 100)})" />`;
}
