"""Concentric rosette / mandala pattern.

A tile grid where each tile contains a centred rosette: concentric rings
plus radial spokes. The seed varies ring count and spoke parity per tile,
giving variety without breaking the repeated motif feel.

Roles:
  bg   - empty
  fg   - ring lines + spokes
  acc  - inner secondary ring
  hi   - centre dot (foil at tier 2)
"""

from __future__ import annotations

import numpy as np
from PIL import Image

from ...roles import ROLE_BG, ROLE_FG, ROLE_ACC, ROLE_HI
from ...variance import lerp, smoothstep, clamp01


def render(
    width: int = 160,
    height: int = 224,
    seed: int = 0,
    float_: float = 0.5,
    tile: int = 32,
) -> Image.Image:
    if width % tile or height % tile:
        raise ValueError(f"width/height must be multiples of tile ({tile})")

    rng = np.random.default_rng(np.uint64(seed))
    cols = width // tile
    rows = height // tile

    f = clamp01(float_)
    line = lerp(0.6, 1.6, smoothstep(f))  # ring/spoke half-thickness in px

    canvas = np.full((height, width), ROLE_BG, dtype=np.uint8)

    yy, xx = np.mgrid[0:tile, 0:tile].astype(np.float32)
    cx = cy = (tile - 1) / 2
    rad = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    ang = np.arctan2(yy - cy, xx - cx)
    max_r = tile / 2 - 1

    for r in range(rows):
        for c in range(cols):
            tile_seed = rng.integers(0, 2**31)
            tr = np.random.default_rng(np.uint64(tile_seed))
            n_rings = int(tr.integers(2, 4))         # 2 or 3 rings
            n_spokes = int(tr.choice([4, 6, 8]))     # rotational symmetry choice
            ring_radii = np.linspace(max_r * 0.35, max_r * 0.95, n_rings)

            tile_canvas = np.full((tile, tile), ROLE_BG, dtype=np.uint8)

            # Outer rings -> fg
            for i, R in enumerate(ring_radii):
                ring_mask = np.abs(rad - R) < line
                tile_canvas[ring_mask] = ROLE_FG

            # Spokes -> fg, but only between innermost and outermost ring
            in_band = (rad > ring_radii[0] * 0.4) & (rad < ring_radii[-1])
            spoke_ang = (ang * n_spokes) / (2 * np.pi)
            spoke_phase = spoke_ang - np.round(spoke_ang)
            spoke_mask = (np.abs(spoke_phase) < 0.05) & in_band
            tile_canvas[spoke_mask] = ROLE_FG

            # Inner small ring -> acc
            inner_R = ring_radii[0] * 0.55
            tile_canvas[np.abs(rad - inner_R) < max(0.7, line * 0.7)] = ROLE_ACC

            # Centre dot -> hi
            tile_canvas[rad < max(1.4, line * 1.3)] = ROLE_HI

            canvas[r * tile : (r + 1) * tile, c * tile : (c + 1) * tile] = tile_canvas

    return Image.fromarray(canvas, mode="L")
