"""Named palettes used across procedural generators.

Each palette is a dict of role -> RGB tuple. Roles are conventional:
  bg   - dominant background
  fg   - dominant figure / line work
  acc  - secondary accent / halo / cell edge
  hi   - bright accent / foil / sparkle highlight

Palette and tier are independent axes:
  - Palette decides the four colours mapped onto roles (skin identity)
  - Tier decides which roles are visible + which fx engage (rarity)

`palette_for_tier()` is kept for the legacy default ladder, but the
preferred call is `palette_by_name(name)` so one field can be re-skinned
into many SKUs by varying just the palette.
"""

from __future__ import annotations

RGB = tuple[int, int, int]


PALETTES: dict[str, dict[str, RGB]] = {
    "paper": {
        "bg": (236, 224, 200),
        "fg": (88, 64, 48),
        "acc": (160, 110, 70),
        "hi":  (220, 180, 110),
    },
    "slavic_red": {
        "bg": (235, 215, 180),
        "fg": (158, 38, 36),
        "acc": (60, 30, 28),
        "hi":  (212, 168, 76),
    },
    "khokhloma": {
        "bg": (22, 16, 14),
        "fg": (188, 38, 30),
        "acc": (228, 168, 72),
        "hi":  (242, 220, 140),
    },
    "indigo_gold": {
        "bg": (28, 30, 64),
        "fg": (212, 168, 76),
        "acc": (148, 120, 56),
        "hi":  (242, 220, 140),
    },
    "brass": {
        "bg": (60, 44, 28),
        "fg": (192, 148, 72),
        "acc": (120, 88, 44),
        "hi":  (240, 220, 140),
    },
    "porcelain_blue": {
        "bg": (236, 240, 244),
        "fg": (32, 60, 124),
        "acc": (74, 116, 180),
        "hi":  (218, 232, 248),
    },
    "amethyst": {
        "bg": (28, 18, 44),
        "fg": (148, 96, 192),
        "acc": (84, 56, 120),
        "hi":  (236, 198, 248),
    },
    "verdigris": {
        "bg": (38, 60, 56),
        "fg": (180, 220, 188),
        "acc": (96, 140, 124),
        "hi":  (236, 232, 184),
    },
    "mono": {
        "bg": (240, 240, 240),
        "fg": (24, 24, 24),
        "acc": (130, 130, 130),
        "hi":  (255, 255, 255),
    },
}


# Default tier ladder — a convenience, not a constraint.
TIER_PALETTES: dict[int, str] = {
    0: "paper",
    1: "slavic_red",
    2: "khokhloma",
}


def palette_by_name(name: str) -> dict[str, RGB]:
    if name not in PALETTES:
        raise ValueError(f"unknown palette '{name}'; choices={list(PALETTES)}")
    return PALETTES[name]


def palette_for_tier(tier: int) -> dict[str, RGB]:
    return palette_by_name(TIER_PALETTES.get(tier, "paper"))


def get(name: str) -> dict[str, RGB]:  # legacy alias
    return palette_by_name(name)
