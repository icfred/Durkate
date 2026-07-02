"""Curved Truchet tile pattern, vectorised in numpy.

Two outputs:
  render(width, height, seed, float_)        - small per-instance pattern (legacy)
  render_field(width, height, seed)          - large pattern texture for the
                                                CSGO-style window-sample model

Both emit mode-'L' indexed sprites (4-region role mask). The field has built-in
spatial variation (thickness gradient, sparkle density gradient) so different
UV windows land on visibly different patterns.
"""

from __future__ import annotations

import numpy as np
from PIL import Image

from ...roles import ROLE_BG, ROLE_FG, ROLE_ACC, ROLE_HI
from ...variance import lerp, smoothstep, clamp01


def _smooth_noise_2d(rows: int, cols: int, *, n_features: int = 10, seed: int = 0) -> np.ndarray:
    """Sum of Gaussian bumps at random positions — smooth, low-freq noise in 0..1."""
    rng = np.random.default_rng(np.uint64(seed))
    yy, xx = np.mgrid[0:rows, 0:cols].astype(np.float32)
    field = np.zeros((rows, cols), dtype=np.float32)
    sigma_min = min(rows, cols) * 0.18
    sigma_max = min(rows, cols) * 0.42
    for _ in range(n_features):
        cx = rng.uniform(0, cols)
        cy = rng.uniform(0, rows)
        sigma = rng.uniform(sigma_min, sigma_max)
        sign = float(rng.choice([-1.0, 1.0]))
        field += sign * np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * sigma ** 2))
    lo, hi = field.min(), field.max()
    return (field - lo) / (hi - lo + 1e-9)


def _truchet_arc_mask(width: int, height: int, tile: int, rotations: np.ndarray) -> np.ndarray:
    """Compute the per-pixel arc-distance field for a Truchet grid."""
    yy, xx = np.mgrid[0:height, 0:width]
    ty = yy // tile
    tx = xx // tile
    lx = (xx % tile) / tile
    ly = (yy % tile) / tile

    d_tl = np.sqrt(lx * lx + ly * ly)
    d_br = np.sqrt((1 - lx) ** 2 + (1 - ly) ** 2)
    d_tr = np.sqrt((1 - lx) ** 2 + ly * ly)
    d_bl = np.sqrt(lx * lx + (1 - ly) ** 2)
    arc_a = np.minimum(np.abs(d_tl - 0.5), np.abs(d_br - 0.5))
    arc_b = np.minimum(np.abs(d_tr - 0.5), np.abs(d_bl - 0.5))
    return np.where(rotations[ty, tx] == 0, arc_a, arc_b), ty, tx


def render(
    width: int = 160,
    height: int = 224,
    seed: int = 0,
    float_: float = 0.5,
    tile: int = 16,
) -> Image.Image:
    """Direct per-instance Truchet (uniform thickness across the canvas)."""
    if width % tile or height % tile:
        raise ValueError(f"width/height must be multiples of tile ({tile})")

    rng = np.random.default_rng(np.uint64(seed))
    cols = width // tile
    rows = height // tile
    rotations = rng.integers(0, 2, size=(rows, cols), dtype=np.int8)

    arc_dist, ty, tx = _truchet_arc_mask(width, height, tile, rotations)

    f = clamp01(float_)
    thickness = lerp(0.06, 0.20, smoothstep(f))
    edge_band = thickness * 0.45

    canvas = np.full((height, width), ROLE_BG, dtype=np.uint8)
    canvas[(arc_dist >= thickness) & (arc_dist < thickness + edge_band)] = ROLE_ACC
    canvas[arc_dist < thickness] = ROLE_FG

    sparkle_rng = np.random.default_rng(np.uint64(seed) ^ np.uint64(0x9E3779B97F4A7C15))
    keep = sparkle_rng.random((rows + 1, cols + 1)) < 0.18
    radius = max(1, int(thickness * tile * 0.35))
    for ny, nx in np.argwhere(keep):
        cy, cx = ny * tile, nx * tile
        y0, y1 = max(0, cy - radius), min(height, cy + radius + 1)
        x0, x1 = max(0, cx - radius), min(width, cx + radius + 1)
        yy2, xx2 = np.mgrid[y0:y1, x0:x1]
        d = np.sqrt((yy2 - cy) ** 2 + (xx2 - cx) ** 2)
        canvas[y0:y1, x0:x1][d <= radius] = ROLE_HI

    return Image.fromarray(canvas, mode="L")


def render_field(
    width: int = 1024,
    height: int = 896,
    seed: int = 0,
    tile: int = 16,
) -> Image.Image:
    """Large Truchet pattern texture with spatial variation.

    Per-tile thickness is modulated by a smooth low-freq noise field, so
    some regions are bold/chunky and others are airy/wispy. Sparkle density
    is also noise-modulated independently — meaning some areas of the field
    are heavily ornamented and others restrained.

    The window sampler (compose.sample_window) extracts card-sized regions;
    each region of this field has visible character.
    """
    if width % tile or height % tile:
        raise ValueError(f"width/height must be multiples of tile ({tile})")

    rng = np.random.default_rng(np.uint64(seed))
    cols = width // tile
    rows = height // tile
    rotations = rng.integers(0, 2, size=(rows, cols), dtype=np.int8)

    # Per-tile scalars from independent noise fields
    thickness_n = _smooth_noise_2d(rows, cols, n_features=14, seed=seed * 7919 + 1)
    sparkle_n = _smooth_noise_2d(rows, cols, n_features=8, seed=seed * 7919 + 2)

    # Map noise -> per-tile thickness. Wider range than the legacy render() so
    # the variation across the field is dramatic enough to chase.
    per_tile_t = 0.05 + thickness_n * 0.22  # 0.05 .. 0.27 of tile

    arc_dist, ty, tx = _truchet_arc_mask(width, height, tile, rotations)
    thickness = per_tile_t[ty, tx]
    edge_band = thickness * 0.45

    canvas = np.full((height, width), ROLE_BG, dtype=np.uint8)
    canvas[(arc_dist >= thickness) & (arc_dist < thickness + edge_band)] = ROLE_ACC
    canvas[arc_dist < thickness] = ROLE_FG

    # Sparkle nodes at tile corners; per-tile probability noise-modulated.
    sparkle_rng = np.random.default_rng(np.uint64(seed) ^ np.uint64(0x9E3779B97F4A7C15))
    rolls = sparkle_rng.random((rows + 1, cols + 1))
    # Map per-corner -> nearest tile (corner at grid (i, j) belongs to tile (i-1, j-1) clamp).
    ti = np.clip(np.arange(rows + 1) - 1, 0, rows - 1)
    tj = np.clip(np.arange(cols + 1) - 1, 0, cols - 1)
    NI, NJ = np.meshgrid(ti, tj, indexing="ij")
    keep_p = 0.06 + 0.45 * sparkle_n[NI, NJ]  # 0.06 .. 0.51
    keep = rolls < keep_p

    for ny, nx in np.argwhere(keep):
        cy, cx = int(ny * tile), int(nx * tile)
        local_t = per_tile_t[min(int(ny), rows - 1), min(int(nx), cols - 1)]
        radius = max(1, int(local_t * tile * 0.45))
        y0, y1 = max(0, cy - radius), min(height, cy + radius + 1)
        x0, x1 = max(0, cx - radius), min(width, cx + radius + 1)
        yy2, xx2 = np.mgrid[y0:y1, x0:x1]
        d = np.sqrt((yy2 - cy) ** 2 + (xx2 - cx) ** 2)
        canvas[y0:y1, x0:x1][d <= radius] = ROLE_HI

    return Image.fromarray(canvas, mode="L")
