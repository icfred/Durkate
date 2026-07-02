"""Compose indexed pattern sprites into game-ready card backs.

Two render flows:
  render_card_back              - direct per-instance pattern (legacy)
  render_card_back_from_field   - CSGO-style: sample a window from a large
                                  pattern field, recolour, apply runtime fx

The field+window+fx flow is the one Pixi mirrors at runtime: ship the
indexed field once, the shader does sample_window + colorize + fx per frame.
"""

from __future__ import annotations

from typing import Callable

import numpy as np
from PIL import Image, ImageDraw

from .palette import palette_for_tier, palette_by_name
from .roles import ROLE_BG, ROLE_FG, ROLE_ACC, ROLE_HI
from .variance import lerp, smoothstep, clamp01
from .generative.patterns import truchet, lattice, rosette, voronoi


CARD_W = 320
CARD_H = 448
DEFAULT_PIXEL_SCALE = 2


PATTERNS: dict[str, Callable] = {
    "truchet": truchet.render,
    "lattice": lattice.render,
    "rosette": rosette.render,
    "voronoi": voronoi.render,
}

FIELD_PATTERNS: dict[str, Callable] = {
    "truchet": truchet.render_field,
    "voronoi": voronoi.render_field,
}


def _resolve_palette(palette: str | dict | None, tier: int) -> dict:
    """Palette can be: explicit dict, name, or None (fall back to tier)."""
    if palette is None:
        return palette_for_tier(tier)
    if isinstance(palette, str):
        return palette_by_name(palette)
    return palette


# --- core utilities ----------------------------------------------------------

def colorize(indexed: Image.Image, palette: dict, *, hide_acc: bool = False, hide_hi: bool = False) -> Image.Image:
    arr = np.array(indexed)
    out = np.empty((*arr.shape, 3), dtype=np.uint8)
    out[arr == ROLE_BG] = palette["bg"]
    out[arr == ROLE_FG] = palette["fg"]
    out[arr == ROLE_ACC] = palette["bg"] if hide_acc else palette["acc"]
    out[arr == ROLE_HI] = palette["bg"] if hide_hi else palette["hi"]
    return Image.fromarray(out, mode="RGB")


def sample_window(field: Image.Image, pattern_index: int, *, w: int, h: int) -> Image.Image:
    """Deterministic UV window into a field, given a pattern_index.

    Hash the index to (x, y, h-flip). Same index always returns the same
    window. The hash means consecutive indices land on dramatically
    different windows — there's no "noise floor" of similar-looking nearby
    indices.
    """
    arr = np.array(field)
    fh, fw = arr.shape
    if fw < w or fh < h:
        raise ValueError(f"field {fw}x{fh} too small for {w}x{h} window")

    h_idx = (int(pattern_index) * 2654435761) & 0xFFFFFFFF
    max_x = fw - w
    max_y = fh - h
    x = h_idx % (max_x + 1)
    y = (h_idx >> 16) % (max_y + 1)
    flip = bool((h_idx >> 12) & 1)

    window = arr[y : y + h, x : x + w]
    if flip:
        window = np.fliplr(window)
    return Image.fromarray(window.copy(), mode="L")


def apply_runtime_fx(rgb: Image.Image, indexed: Image.Image, float_: float, tier: int) -> Image.Image:
    """Float-driven runtime effects, per-pixel and role-aware.

    Effects (each gated by tier and float_):
      vibrancy   - saturation lerp around the natural palette
      foil sweep - hi-role pixels get a diagonal shimmer (tier 2+)
      edge glow  - acc-role pixels lighten with float (tier 1+)
      distress   - bg-role pixels noise-multiplied at high float

    The Pixi shader will do all of these at frame time; this function is
    the static-preview equivalent, useful for catalog screenshots.
    """
    arr = np.array(rgb).astype(np.float32)
    idx = np.array(indexed)
    h, w = idx.shape
    f = clamp01(float_)

    # 1. Vibrancy lerp around per-pixel grayscale
    gray = arr.mean(axis=2, keepdims=True)
    sat = lerp(0.55, 1.45, smoothstep(f))
    arr = gray + (arr - gray) * sat

    # 2. Foil sweep on hi pixels (tier 2 only)
    if tier >= 2:
        hi_mask = idx == ROLE_HI
        if hi_mask.any():
            yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
            phase = (xx + yy) / (w + h) * 12.0 + f * 6.0
            sweep = 0.5 + 0.5 * np.sin(phase)
            shimmer = sweep * (0.4 + 0.6 * f)
            for c in range(3):
                arr[..., c] = np.where(
                    hi_mask,
                    np.clip(arr[..., c] * (0.6 + shimmer * 0.7) + shimmer * 80 * f, 0, 255),
                    arr[..., c],
                )

    # 3. Edge glow on acc pixels (tier 1+)
    if tier >= 1 and f > 0.25:
        acc_mask = idx == ROLE_ACC
        if acc_mask.any():
            glow = (f - 0.25) / 0.75
            for c in range(3):
                arr[..., c] = np.where(
                    acc_mask,
                    np.clip(arr[..., c] + (255 - arr[..., c]) * glow * 0.4, 0, 255),
                    arr[..., c],
                )

    # 4. Distress noise on bg pixels at high float
    if f > 0.7:
        bg_mask = idx == ROLE_BG
        if bg_mask.any():
            distress_amt = (f - 0.7) / 0.3
            noise = np.random.default_rng(int(f * 1000) ^ tier * 17).random((h, w)).astype(np.float32) - 0.5
            scale = 35 * distress_amt
            for c in range(3):
                arr[..., c] = np.where(bg_mask, np.clip(arr[..., c] + noise * scale, 0, 255), arr[..., c])

    return Image.fromarray(arr.astype(np.uint8), mode="RGB")


# --- direct (per-instance) render flow --------------------------------------

def render_card_back(
    seed: int,
    float_: float,
    tier: int,
    *,
    pattern: str = "truchet",
    palette: str | dict | None = None,
    width: int = CARD_W,
    height: int = CARD_H,
    pixel_scale: int = DEFAULT_PIXEL_SCALE,
    frame: bool = True,
    apply_fx: bool = True,
    **pattern_kwargs,
) -> Image.Image:
    if pattern not in PATTERNS:
        raise ValueError(f"unknown pattern '{pattern}'; choices={list(PATTERNS)}")
    iw, ih = width // pixel_scale, height // pixel_scale
    indexed = PATTERNS[pattern](width=iw, height=ih, seed=seed, float_=float_, **pattern_kwargs)
    return _bake(
        indexed, float_, tier,
        palette=_resolve_palette(palette, tier),
        iw=iw, ih=ih, width=width, height=height, frame=frame, apply_fx=apply_fx,
    )


# --- field + window flow (CSGO-style) ---------------------------------------

def render_card_back_from_field(
    field: Image.Image,
    pattern_index: int,
    float_: float,
    tier: int,
    *,
    palette: str | dict | None = None,
    width: int = CARD_W,
    height: int = CARD_H,
    pixel_scale: int = DEFAULT_PIXEL_SCALE,
    frame: bool = True,
    apply_fx: bool = True,
) -> Image.Image:
    iw, ih = width // pixel_scale, height // pixel_scale
    indexed = sample_window(field, pattern_index, w=iw, h=ih)
    return _bake(
        indexed, float_, tier,
        palette=_resolve_palette(palette, tier),
        iw=iw, ih=ih, width=width, height=height, frame=frame, apply_fx=apply_fx,
    )


def _bake(
    indexed: Image.Image,
    float_: float,
    tier: int,
    *,
    palette: dict,
    iw: int,
    ih: int,
    width: int,
    height: int,
    frame: bool,
    apply_fx: bool,
) -> Image.Image:

    # Tier-gate (replicate the shader's role-hiding logic)
    arr = np.array(indexed)
    if tier < 1:
        arr[arr == ROLE_ACC] = ROLE_BG
    if tier < 2:
        arr[arr == ROLE_HI] = ROLE_BG
    indexed_gated = Image.fromarray(arr, mode="L")

    coloured = colorize(indexed_gated, palette)
    if apply_fx:
        coloured = apply_runtime_fx(coloured, indexed_gated, float_, tier)

    if frame:
        draw = ImageDraw.Draw(coloured)
        draw.rectangle((0, 0, iw - 1, ih - 1), outline=palette["acc"], width=1)
        if tier >= 1:
            inner = palette["hi"] if tier >= 2 else palette["fg"]
            draw.rectangle((2, 2, iw - 3, ih - 3), outline=inner, width=1)

    return coloured.resize((width, height), Image.Resampling.NEAREST)


# --- layout helpers ---------------------------------------------------------

def lay_out_hand(cards: list[Image.Image], gap: int = 12) -> Image.Image:
    if not cards:
        raise ValueError("hand is empty")
    w, h = cards[0].size
    strip = Image.new("RGBA", (len(cards) * w + (len(cards) - 1) * gap, h), (0, 0, 0, 0))
    for i, card in enumerate(cards):
        strip.paste(card, (i * (w + gap), 0))
    return strip


def lay_out_grid(cards: list[Image.Image], cols: int, gap: int = 16) -> Image.Image:
    if not cards:
        raise ValueError("grid is empty")
    w, h = cards[0].size
    rows = (len(cards) + cols - 1) // cols
    grid = Image.new("RGBA", (cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap), (0, 0, 0, 0))
    for i, card in enumerate(cards):
        r, c = i // cols, i % cols
        grid.paste(card, (c * (w + gap), r * (h + gap)))
    return grid


def lay_out_stack(cards: list[Image.Image], offset: int = 6) -> Image.Image:
    if not cards:
        raise ValueError("stack is empty")
    w, h = cards[0].size
    pad = offset * (len(cards) - 1)
    stack = Image.new("RGBA", (w + pad, h + pad), (0, 0, 0, 0))
    for i, card in enumerate(cards):
        stack.paste(card, (i * offset, i * offset))
    return stack
