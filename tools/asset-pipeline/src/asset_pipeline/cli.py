"""Typer CLI entry for the asset pipeline.

Pattern selection is unified under `--pattern` across commands.

Card-back commands (full preview bake):
  cardback                 - render one card back
  cardback-tiers           - same (seed, float) at tier 0/1/2
  cardback-row             - row of N varied seeds at one tier
  cardback-stack           - offset stack (deck pile)
  pattern-matrix           - one big preview: every pattern x every tier

Pattern asset commands (the indexed sprite — what Pixi consumes):
  pattern-sprite           - emit raw indexed L sprite for one (pattern, seed)
  pattern-sprite-row       - row of indexed sprites varied by seed
"""

from __future__ import annotations

from pathlib import Path

import typer
from PIL import Image, ImageDraw, ImageFont

from .compose import (
    CARD_W,
    CARD_H,
    DEFAULT_PIXEL_SCALE,
    PATTERNS,
    FIELD_PATTERNS,
    render_card_back,
    render_card_back_from_field,
    colorize,
    lay_out_hand,
    lay_out_grid,
    lay_out_stack,
)
from .palette import palette_for_tier

app = typer.Typer(add_completion=False, no_args_is_help=True)


def _validate_pattern(name: str) -> None:
    if name not in PATTERNS:
        raise typer.BadParameter(f"unknown pattern '{name}'; choices={list(PATTERNS)}")


@app.command(name="cardback")
def cardback_cmd(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/cardback.png"), "--out", "-o"),
    seed: int = typer.Option(42, "--seed"),
    float_: float = typer.Option(0.55, "--float", "-f"),
    tier: int = typer.Option(1, "--tier", "-t"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
) -> None:
    """Render a single composed card back."""
    _validate_pattern(pattern)
    img = render_card_back(seed=seed, float_=float_, tier=tier, pattern=pattern, pixel_scale=pixel_scale)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    typer.echo(f"wrote {out}  pattern={pattern} seed={seed} float={float_} tier={tier}")


@app.command(name="cardback-tiers")
def cardback_tiers(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/cardback_tiers.png"), "--out", "-o"),
    seed: int = typer.Option(42, "--seed"),
    float_: float = typer.Option(0.55, "--float", "-f"),
    gap: int = typer.Option(20, "--gap"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
) -> None:
    """Same (seed, float) at tier 0/1/2 side by side."""
    _validate_pattern(pattern)
    cards = [render_card_back(seed=seed, float_=float_, tier=t, pattern=pattern, pixel_scale=pixel_scale) for t in (0, 1, 2)]
    strip = lay_out_hand(cards, gap=gap)
    out.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out)
    typer.echo(f"wrote {out}  pattern={pattern}")


@app.command(name="cardback-row")
def cardback_row(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/cardback_row.png"), "--out", "-o"),
    tier: int = typer.Option(1, "--tier", "-t"),
    seeds: str = typer.Option("11,23,41,67,89", "--seeds"),
    floats: str = typer.Option("0.30,0.45,0.55,0.65,0.80", "--floats"),
    gap: int = typer.Option(16, "--gap"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
) -> None:
    """Row of varied (seed, float) cards at one tier."""
    _validate_pattern(pattern)
    seed_list = [int(s) for s in seeds.split(",")]
    float_list = [float(f) for f in floats.split(",")]
    if len(seed_list) != len(float_list):
        raise typer.BadParameter("seeds and floats must have equal length")
    cards = [render_card_back(seed=s, float_=f, tier=tier, pattern=pattern, pixel_scale=pixel_scale) for s, f in zip(seed_list, float_list)]
    strip = lay_out_hand(cards, gap=gap)
    out.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out)
    typer.echo(f"wrote {out}  pattern={pattern} tier={tier} n={len(cards)}")


@app.command(name="cardback-stack")
def cardback_stack(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/cardback_stack.png"), "--out", "-o"),
    seed: int = typer.Option(42, "--seed"),
    float_: float = typer.Option(0.55, "--float", "-f"),
    tier: int = typer.Option(2, "--tier", "-t"),
    count: int = typer.Option(8, "--count"),
    offset: int = typer.Option(6, "--offset"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
) -> None:
    """Offset stack of identical cards — deck-pile look."""
    _validate_pattern(pattern)
    cards = [render_card_back(seed=seed, float_=float_, tier=tier, pattern=pattern, pixel_scale=pixel_scale) for _ in range(count)]
    stack = lay_out_stack(cards, offset=offset)
    out.parent.mkdir(parents=True, exist_ok=True)
    stack.save(out)
    typer.echo(f"wrote {out}  pattern={pattern} count={count}")


@app.command(name="pattern-matrix")
def pattern_matrix(
    out: Path = typer.Option(Path("data/preview/pattern_matrix.png"), "--out", "-o"),
    seed: int = typer.Option(42, "--seed"),
    float_: float = typer.Option(0.55, "--float", "-f"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
    gap: int = typer.Option(18, "--gap"),
) -> None:
    """One big preview: every pattern (rows) x every tier (cols)."""
    cards = []
    for p in PATTERNS:
        for t in (0, 1, 2):
            cards.append(render_card_back(seed=seed, float_=float_, tier=t, pattern=p, pixel_scale=pixel_scale))
    grid = lay_out_grid(cards, cols=3, gap=gap)
    out.parent.mkdir(parents=True, exist_ok=True)
    grid.save(out)
    typer.echo(f"wrote {out}  patterns={list(PATTERNS)}")


# --- raw indexed sprites (what actually ships to Pixi) ------------------------

@app.command(name="pattern-sprite")
def pattern_sprite(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/sprite.png"), "--out", "-o"),
    width: int = typer.Option(160, "--width"),
    height: int = typer.Option(224, "--height"),
    seed: int = typer.Option(0, "--seed"),
    float_: float = typer.Option(0.5, "--float", "-f"),
) -> None:
    """Emit the raw indexed L sprite (the Pixi-bound asset, not a preview)."""
    _validate_pattern(pattern)
    img = PATTERNS[pattern](width=width, height=height, seed=seed, float_=float_)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    typer.echo(f"wrote {out}  pattern={pattern} mode={img.mode} size={img.size}")


# --- CSGO-style: field + UV window + runtime fx ----------------------------

@app.command(name="field-preview")
def field_preview(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/field.png"), "--out", "-o"),
    seed: int = typer.Option(0, "--seed"),
    width: int = typer.Option(1024, "--width"),
    height: int = typer.Option(896, "--height"),
    tier: int = typer.Option(2, "--tier", "-t"),
    bake: bool = typer.Option(True, "--bake/--raw", help="Bake with tier palette, or emit raw indexed L"),
) -> None:
    """Render the full pattern field at one tier (or raw indexed)."""
    if pattern not in FIELD_PATTERNS:
        raise typer.BadParameter(f"no field renderer for '{pattern}'; available: {list(FIELD_PATTERNS)}")
    field = FIELD_PATTERNS[pattern](width=width, height=height, seed=seed)
    out.parent.mkdir(parents=True, exist_ok=True)
    if bake:
        coloured = colorize(field, palette_for_tier(tier))
        coloured.save(out)
    else:
        field.save(out)
    typer.echo(f"wrote {out}  ({width}x{height}, mode={field.mode if not bake else 'RGB'})")


@app.command(name="pattern-hunt")
def pattern_hunt(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/pattern_hunt.png"), "--out", "-o"),
    field_seed: int = typer.Option(0, "--field-seed"),
    field_w: int = typer.Option(1024, "--field-width"),
    field_h: int = typer.Option(896, "--field-height"),
    tier: int = typer.Option(2, "--tier", "-t"),
    cols: int = typer.Option(4, "--cols"),
    rows: int = typer.Option(3, "--rows"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
    seed_floats: bool = typer.Option(True, "--seed-floats/--fixed-floats", help="Vary float per cell"),
) -> None:
    """One field, many windows. CSGO-style: pattern_index produces variety."""
    if pattern not in FIELD_PATTERNS:
        raise typer.BadParameter(f"no field renderer for '{pattern}'")
    field = FIELD_PATTERNS[pattern](width=field_w, height=field_h, seed=field_seed)

    n = cols * rows
    cards = []
    rng = __import__("random").Random(field_seed)
    for i in range(n):
        idx = rng.randint(0, 10_000)
        f = (rng.random() if seed_floats else 0.55)
        cards.append(render_card_back_from_field(field, idx, f, tier, pixel_scale=pixel_scale))
    grid = lay_out_grid(cards, cols=cols, gap=16)
    out.parent.mkdir(parents=True, exist_ok=True)
    grid.save(out)
    typer.echo(f"wrote {out}  field={field_w}x{field_h} seed={field_seed} cells={n}")


@app.command(name="axes-demo")
def axes_demo(
    pattern: str = typer.Option("voronoi", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/axes_demo.png"), "--out", "-o"),
    field_seed: int = typer.Option(0, "--field-seed"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
    pattern_index: int = typer.Option(42, "--pattern-index"),
    base_palette: str = typer.Option("slavic_red", "--palette"),
    base_tier: int = typer.Option(2, "--tier"),
    base_float: float = typer.Option(0.65, "--float", "-f"),
) -> None:
    """Four-axis variation grid: each row varies ONE shader uniform.

    Row 1 (pattern_index): same field, different UV windows
    Row 2 (palette):       same window, different palettes (skin variants)
    Row 3 (tier):          same window+palette, tier 0/1/2 (rarity gating)
    Row 4 (float):         same window+palette+tier, float spectrum (wear/fx)
    """
    if pattern not in FIELD_PATTERNS:
        raise typer.BadParameter(f"no field renderer for '{pattern}'; available: {list(FIELD_PATTERNS)}")

    field = FIELD_PATTERNS[pattern](width=1024, height=896, seed=field_seed)
    typer.echo(f"  field generated: pattern={pattern} seed={field_seed}")

    rows: list[list[Image.Image]] = []
    labels: list[str] = []

    # Row 1: pattern_index varies (4 windows from same field)
    indices = [11, 73, 314, 1729]
    rows.append([
        render_card_back_from_field(field, idx, base_float, base_tier, palette=base_palette, pixel_scale=pixel_scale)
        for idx in indices
    ])
    labels.append(f"pattern_index = {indices}")

    # Row 2: palette varies (4 different palettes, same window)
    palettes = ["slavic_red", "indigo_gold", "porcelain_blue", "verdigris"]
    rows.append([
        render_card_back_from_field(field, pattern_index, base_float, base_tier, palette=p, pixel_scale=pixel_scale)
        for p in palettes
    ])
    labels.append(f"palette = {palettes}")

    # Row 3: tier varies (3 tiers + a 4th cell duplicating tier 2 with extreme float for "fx max")
    tier_cells = [
        render_card_back_from_field(field, pattern_index, base_float, 0, palette=base_palette, pixel_scale=pixel_scale),
        render_card_back_from_field(field, pattern_index, base_float, 1, palette=base_palette, pixel_scale=pixel_scale),
        render_card_back_from_field(field, pattern_index, base_float, 2, palette=base_palette, pixel_scale=pixel_scale),
        render_card_back_from_field(field, pattern_index, 1.0, 2, palette=base_palette, pixel_scale=pixel_scale),
    ]
    rows.append(tier_cells)
    labels.append(f"tier = [0, 1, 2, 2 + float=1.0]")

    # Row 4: float varies
    floats = [0.0, 0.33, 0.66, 1.0]
    rows.append([
        render_card_back_from_field(field, pattern_index, f, base_tier, palette=base_palette, pixel_scale=pixel_scale)
        for f in floats
    ])
    labels.append(f"float = {floats}")

    # Compose into one labeled image
    cw, ch = rows[0][0].size
    cols_n = max(len(r) for r in rows)
    label_h = 28
    row_gap = 16
    col_gap = 14
    margin = 24

    total_w = margin * 2 + cols_n * cw + (cols_n - 1) * col_gap
    total_h = margin + len(rows) * (ch + label_h + row_gap) - row_gap + margin
    canvas = Image.new("RGBA", (total_w, total_h), (24, 22, 26, 255))
    draw = ImageDraw.Draw(canvas)

    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
    except OSError:
        font = ImageFont.load_default()

    y = margin
    for label, row in zip(labels, rows):
        draw.text((margin, y), label, fill=(220, 220, 226, 255), font=font)
        y += label_h
        for c, card in enumerate(row):
            x = margin + c * (cw + col_gap)
            canvas.paste(card, (x, y))
        y += ch + row_gap

    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out)
    typer.echo(f"wrote {out}  pattern={pattern}")


@app.command(name="float-spectrum")
def float_spectrum(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/float_spectrum.png"), "--out", "-o"),
    field_seed: int = typer.Option(0, "--field-seed"),
    pattern_index: int = typer.Option(42, "--pattern-index"),
    tier: int = typer.Option(2, "--tier", "-t"),
    floats: str = typer.Option("0.0,0.2,0.4,0.6,0.8,1.0", "--floats"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
) -> None:
    """Same window, varying float — shows wear/foil/glow effect spectrum."""
    if pattern not in FIELD_PATTERNS:
        raise typer.BadParameter(f"no field renderer for '{pattern}'")
    field = FIELD_PATTERNS[pattern](width=1024, height=896, seed=field_seed)
    float_list = [float(f) for f in floats.split(",")]
    cards = [render_card_back_from_field(field, pattern_index, f, tier, pixel_scale=pixel_scale) for f in float_list]
    strip = lay_out_hand(cards, gap=14)
    out.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out)
    typer.echo(f"wrote {out}  pattern_index={pattern_index} floats={float_list}")


@app.command(name="pattern-seeds-row")
def pattern_seeds_row(
    pattern: str = typer.Option("truchet", "--pattern", "-p"),
    out: Path = typer.Option(Path("data/preview/seeds_row.png"), "--out", "-o"),
    tier: int = typer.Option(2, "--tier", "-t"),
    seeds: str = typer.Option("1,2,3,4,5,6", "--seeds"),
    float_: float = typer.Option(0.55, "--float", "-f"),
    pixel_scale: int = typer.Option(DEFAULT_PIXEL_SCALE, "--pixel-scale"),
) -> None:
    """One pattern, many seeds, all at the same tier — shows seed-driven variance."""
    _validate_pattern(pattern)
    seed_list = [int(s) for s in seeds.split(",")]
    cards = [render_card_back(seed=s, float_=float_, tier=tier, pattern=pattern, pixel_scale=pixel_scale) for s in seed_list]
    strip = lay_out_hand(cards, gap=14)
    out.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out)
    typer.echo(f"wrote {out}  pattern={pattern} seeds={seed_list}")
