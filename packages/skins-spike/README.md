# @durak/skins-spike

## Purpose

Procedural card-skin rendering: every cosmetic property of a card is
encoded into a short string. Decode the string to get a fully-specified
`SkinSpec`; pass that into `SkinnedCard` to render. There is no parallel
tunables path — every dial that affects the rendered card lives on the
spec, so a code uniquely identifies a card.

The `-spike` suffix is retained for now while the package matures; an
ADR will rename it once the API stops shifting.

## Architecture: compose, not replace

`SkinnedCard` is a Pixi `Container` that **wraps** a base card primitive
(typically the in-game `CardView` from `apps/web/src/cards`) and layers
cosmetic effects on top. It does not draw a card from scratch.
`applySkin(null)` removes all effects and the wrapper renders identical
to the bare base.

## SkinSpec axes

| Axis | Range | Bits |
|---|---|---|
| `pattern.index` | 0..7 | 3 |
| `pattern.offsetX` / `offsetY` | 0..1 | 6 + 6 |
| `pattern.scale` | 0.5..3 | 6 |
| `pattern.overlayAlpha` | 0..1 | 6 |
| `cardBackground` | 0..N-1 | 3 |
| `colorway` | 0..M-1 | 3 |
| `tint.hue` | -1..1 | 6 |
| `tint.saturation` | 0..2 | 6 |
| `tint.brightness` | 0..2 | 6 |
| `finish` | matte / silver / gold / bronze / holographic | 3 |
| `finishStrength` | 0..1 | 6 |
| `cellSize` | 1..8 | 4 |
| `coverageBias` | 0..1 | 6 |
| `depth` | 0..1.5 | 6 |
| `wear` | 0..1 | 6 |

86 bits, packed MSB-first, padded to a multiple of 5 and rendered as
base32 (RFC 4648-hex lowercase): 18 chars.

## Public API

```ts
import {
  decode,
  encode,
  rollCode,
  rollSpec,
  SkinnedCard,
  type SkinSpec,
} from "@durak/skins-spike";
```

- `encode(spec): string` — pack a spec into its 18-char code.
- `decode(code): SkinSpec` — unpack a code into a fully-specified spec.
  Round-trips through `encode` to within per-axis quantisation tolerance.
- `rollSpec(rand)` / `rollCode(rand)` — uniformly-random valid spec or
  the corresponding code, deterministic in the supplied RNG.
- `SkinnedCard({ base, baseWidth, baseHeight, assets })` — wraps any
  Pixi `Container` and applies cosmetic effects.
- `applySkin(spec | null, axes?)` — `null` means no skin (bare base).

## Invariants

- `decode` is pure. No `Math.random()`, no wall-clock reads.
- Same code, same axes-active set: same pixels.
- `applySkin(null)` produces a bare base. Re-applying replaces the
  prior effect set; effects do not accumulate.
- `decode(encode(spec))` is idempotent — once a spec has been encoded
  and decoded it sits on the quantisation grid and further round-trips
  do not drift.

## Gotchas

- Custom WebGL filter; works in Pixi v8 only.
- `baseWidth`/`baseHeight` size the pattern overlay; pass the actual
  on-screen dimensions of the base, not arbitrary atlas dimensions.
- `SkinAssets.cardSurface` / `cardDecoration` are kept in the type for
  the asset pipeline but the wrapper does not consume them — the base
  provides the card render.
