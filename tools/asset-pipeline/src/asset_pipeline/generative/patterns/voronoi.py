"""Voronoi cell pattern, vectorised in numpy.

Two outputs:
  render(width, height, seed, float_)   - small per-instance pattern (legacy)
  render_field(width, height, seed)     - large stained-glass field for the
                                           CSGO-style window-sample model

The field has density-modulated seed-point placement: some regions of the
texture have small dense cells, others have large open cells. This means
different UV windows land on visibly different "neighbourhoods."
"""

from __future__ import annotations

import numpy as np
from PIL import Image

from ...roles import ROLE_BG, ROLE_FG, ROLE_ACC, ROLE_HI
from ...variance import lerp, smoothstep, clamp01


def _smooth_noise_2d(rows: int, cols: int, *, n_features: int = 8, seed: int = 0) -> np.ndarray:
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


def _voronoi_role_field(width: int, height: int, sx: np.ndarray, sy: np.ndarray, *, edge_band: float, vertex_band: float) -> np.ndarray:
    """Compute a role mask for given seed points."""
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)

    # Track first and second nearest distances + nearest seed index, per pixel.
    nearest = np.full((height, width), -1, dtype=np.int32)
    d1 = np.full((height, width), np.inf, dtype=np.float32)
    d2 = np.full((height, width), np.inf, dtype=np.float32)
    for i in range(len(sx)):
        d = (xx - sx[i]) ** 2 + (yy - sy[i]) ** 2
        new_min = d < d1
        was_d1 = d1.copy()
        d1 = np.where(new_min, d, d1)
        nearest = np.where(new_min, i, nearest)
        between = (~new_min) & (d < d2)
        d2 = np.where(new_min, was_d1, np.where(between, d, d2))

    # Two-colour cells by seed-index parity (deterministic).
    cell_color = (nearest & 1) == 0
    canvas = np.where(cell_color, ROLE_FG, ROLE_BG).astype(np.uint8)

    edge = (np.sqrt(d2) - np.sqrt(d1)) < edge_band
    canvas[edge] = ROLE_ACC

    # Vertices: very narrow band, decimated to dots.
    vertex_seed = (np.sqrt(d2) - np.sqrt(d1)) < vertex_band
    ys, xs = np.where(vertex_seed)
    if len(ys):
        idx = (ys // 4 * 1009 + xs // 4) % 8
        keep = idx == 0
        for cy, cx in zip(ys[keep], xs[keep]):
            radius = 1
            y0, y1 = max(0, cy - radius), min(height, cy + radius + 1)
            x0, x1 = max(0, cx - radius), min(width, cx + radius + 1)
            canvas[y0:y1, x0:x1] = ROLE_HI

    return canvas


def render(
    width: int = 160,
    height: int = 224,
    seed: int = 0,
    float_: float = 0.5,
    points: int | None = None,
) -> Image.Image:
    """Direct per-instance Voronoi (uniform density)."""
    rng = np.random.default_rng(np.uint64(seed))
    f = clamp01(float_)
    if points is None:
        points = int(lerp(18, 60, smoothstep(f)))

    cols = max(2, int(np.sqrt(points * width / height)))
    rows = max(2, points // cols)
    px = np.linspace(0, width, cols + 1)[:-1] + (width / cols) * 0.5
    py = np.linspace(0, height, rows + 1)[:-1] + (height / rows) * 0.5
    gx, gy = np.meshgrid(px, py)
    sx = gx.ravel() + (rng.random(rows * cols) - 0.5) * (width / cols) * 0.7
    sy = gy.ravel() + (rng.random(rows * cols) - 0.5) * (height / rows) * 0.7
    sx = np.clip(sx, 0, width - 1).astype(np.float32)
    sy = np.clip(sy, 0, height - 1).astype(np.float32)

    edge_band = lerp(1.0, 2.5, smoothstep(f))
    canvas = _voronoi_role_field(width, height, sx, sy, edge_band=edge_band, vertex_band=0.8)
    return Image.fromarray(canvas, mode="L")


def render_field(
    width: int = 1024,
    height: int = 896,
    seed: int = 0,
    n_points: int = 280,
) -> Image.Image:
    """Large Voronoi field with density-modulated cell distribution.

    Some regions of the field will have dense small cells (granular
    stained glass), others will have large open cells (broad mosaic).
    Window samples taken from different locations will look distinct.
    """
    rng = np.random.default_rng(np.uint64(seed))

    # Sampling grid for the density field — coarse enough to be smooth.
    coarse_rows, coarse_cols = 12, 14
    density_n = _smooth_noise_2d(coarse_rows, coarse_cols, n_features=8, seed=seed * 7919 + 11)

    # Rejection-sample seed points biased by density. Point lands in
    # high-density region with higher probability → those regions get
    # more seeds → smaller cells.
    sx_l: list[float] = []
    sy_l: list[float] = []
    attempts = 0
    while len(sx_l) < n_points and attempts < n_points * 30:
        attempts += 1
        ux = rng.uniform(0, width)
        uy = rng.uniform(0, height)
        ti = min(int(uy * coarse_rows / height), coarse_rows - 1)
        tj = min(int(ux * coarse_cols / width), coarse_cols - 1)
        accept_p = 0.15 + 0.85 * density_n[ti, tj]
        if rng.random() < accept_p:
            sx_l.append(ux)
            sy_l.append(uy)
    sx = np.array(sx_l, dtype=np.float32)
    sy = np.array(sy_l, dtype=np.float32)

    canvas = _voronoi_role_field(width, height, sx, sy, edge_band=2.0, vertex_band=1.0)
    return Image.fromarray(canvas, mode="L")
