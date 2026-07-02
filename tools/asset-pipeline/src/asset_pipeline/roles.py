"""Role markers used in indexed pattern sprites.

Every pattern emits a mode-'L' PNG where each pixel is one of these 4
values. The values are spaced evenly (0/85/170/255) so the raw PNG is
human-viewable as a 4-step grayscale (handy for debugging structure)
and shader-decodable via `int(value * 255 / 85)`.

Role meaning by convention:
  bg   - dominant background ("paper")
  fg   - dominant figure / line work
  acc  - secondary accent / halo / cell edge — gated off at tier 0
  hi   - bright highlight / sparkle / foil node — gated off at tier < 2
"""

from __future__ import annotations

ROLE_BG = 0
ROLE_FG = 85
ROLE_ACC = 170
ROLE_HI = 255

ROLES = (ROLE_BG, ROLE_FG, ROLE_ACC, ROLE_HI)
