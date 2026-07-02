"""Diagonal lattice / weave pattern, vectorised in numpy.

Two intersecting families of diagonal stripes (tartan/weave look).
At every crossing the seed picks which strand goes "over" — that's the
woven feel. Float controls strand thickness.

Roles:
  bg   - empty between strands
  fg   - main strand body
  acc  - the under-strand at crossings (gives the weave depth)
  hi   - knot dot at every crossing (foil at tier 2)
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
    spacing: int = 16,
) -> Image.Image:
    if width % spacing or height % spacing:
        raise ValueError(f"width/height must be multiples of spacing ({spacing})")

    rng = np.random.default_rng(np.uint64(seed))

    f = clamp01(float_)
    half = lerp(2.0, 5.0, smoothstep(f))  # half-thickness in px

    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)

    # Two diagonal coordinate axes (positive- and negative-slope).
    u = xx + yy  # / -slope diagonals (lines of constant u)
    v = xx - yy  # \\-slope diagonals (lines of constant v)

    # Distance to nearest stripe centre, in stripe-axis units.
    d_pos = np.abs((u + spacing / 2) % spacing - spacing / 2)
    d_neg = np.abs((v + spacing / 2) % spacing - spacing / 2)

    pos_strand = d_pos < half
    neg_strand = d_neg < half

    canvas = np.full((height, width), ROLE_BG, dtype=np.uint8)
    canvas[pos_strand | neg_strand] = ROLE_FG

    # Crossings: where both strands are present, one is "under" (acc).
    # Per-crossing weave choice from seed: which family is on top.
    # Crossings happen at u%spacing == 0 AND v%spacing == 0 i.e. points where both
    # diagonal lines pass; we pick the per-cell winner with a hash on (u_idx, v_idx).
    u_idx = np.floor((u + spacing / 2) / spacing).astype(np.int32)
    v_idx = np.floor((v + spacing / 2) / spacing).astype(np.int32)
    cell_seed = (u_idx * 73856093) ^ (v_idx * 19349663) ^ np.uint32(seed & 0xFFFFFFFF)
    over_pos = (cell_seed & 1).astype(bool)  # True -> pos family on top

    crossing = pos_strand & neg_strand
    canvas[crossing & over_pos] = ROLE_FG  # pos on top
    # Where neg is on top, pos becomes the acc (under-strand).
    under_pos = crossing & ~over_pos
    canvas[under_pos] = ROLE_ACC
    # Where neg is *under*, mark it acc.
    under_neg = crossing & over_pos
    # over_pos==True means pos wins; the actual neg pixels under are at the centre crossing.
    # The crossing region is currently FG; punch out a small acc patch for the loser.
    # Approximate: at strict crossings (both very close to centre), put acc spots.
    inner = (d_pos < half * 0.6) & (d_neg < half * 0.6)
    canvas[inner & under_neg] = ROLE_ACC

    # Highlight knot at intersection points: a small dot in the centre of every crossing.
    # Find lattice intersection points (where both d_pos and d_neg are minimal).
    intersection_centres = (d_pos < 1.0) & (d_neg < 1.0)
    # Drop sparser highlights using rng so it feels intentional, not every node.
    if intersection_centres.any():
        ys, xs = np.where(intersection_centres)
        keep_mask = rng.random(len(ys)) < 0.45
        for cy, cx, k in zip(ys, xs, keep_mask):
            if not k:
                continue
            radius = max(1, int(half * 0.45))
            y0, y1 = max(0, cy - radius), min(height, cy + radius + 1)
            x0, x1 = max(0, cx - radius), min(width, cx + radius + 1)
            yy2, xx2 = np.mgrid[y0:y1, x0:x1]
            d = np.sqrt((yy2 - cy) ** 2 + (xx2 - cx) ** 2)
            canvas[y0:y1, x0:x1][d <= radius] = ROLE_HI

    return Image.fromarray(canvas, mode="L")
