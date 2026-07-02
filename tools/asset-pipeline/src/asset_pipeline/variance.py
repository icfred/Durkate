"""Float-driven parameter curves.

`float_` is the wear-equivalent (CSGO-style) value in [0, 1] carried per
cosmetic instance. Each generator maps it onto whatever continuous visual
parameter it cares about (line thickness, density, saturation, distress).

Keeping the curve helpers in one place means the relationship between
"low float" and "looks fancy / looks worn" stays consistent across the
asset surface.
"""

from __future__ import annotations


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def smoothstep(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def clamp01(t: float) -> float:
    return max(0.0, min(1.0, t))
