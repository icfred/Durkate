# CLAUDE.md — Durak Design System

> Instructions for AI coding agents (Claude Code, etc.) working in a repo that includes this `design-system/` folder.

## TL;DR for agents

1. **Read `tokens/colors_and_type.css` first** — it's the single source of truth for colors, fonts, spacing, shadows, motion. Use these tokens everywhere. Never hardcode hex values, font names, or px shadows.
2. **Match the mockups in `mockups/`** — open them in a browser to see the target. Especially `table-hifi.html` and `cosmetics-catalogue.html`.
3. **Use sprites from `sprites/`** for any cosmetic — avatars, card backs/faces, banner frames, table felts, action stamps, emotes. Always with `image-rendering: pixelated`.
4. **Reference components in `components/`** — `Components.jsx` has Button, Stamp, Pill, PlayingCard, RankBadge, BottomKeyHints, TopBar. These are JSX in inline-Babel form; port the visual structure to whatever framework the host repo uses (React, Vue, Svelte, native, etc.) but **keep the styling identical**.

## Visual DNA — non-negotiables

- **Colors:** Use only the tokens defined in `colors_and_type.css`. The palette is washed-paper warm + sooty ink + oxidised stamp red + propaganda ochre + faded teal. **No pure white. No pure black. No bright saturated colors.**
- **Typography:** Four faces, four roles. Don't add a fifth.
  - `--font-display` (Oswald) — headlines, stamps, screen titles. Always uppercase.
  - `--font-typewriter` (Special Elite) — body, dossier copy.
  - `--font-pixel` (Silkscreen) — HUD numbers, scoreboard.
  - `--font-mono` (JetBrains Mono) — keybind chips, timestamps, IDs.
- **Corners:** Sharp. Default radius is 0–2px. The largest allowed radius is `--r-3` (4px) for buttons. `--r-pill` (999px) is reserved for status dots only — never on buttons or cards.
- **Shadows:** Hard offset, no blur. `--sh-paper` (`2px 2px 0 var(--ink-100)`) is the workhorse. Never use `box-shadow: 0 4px 12px rgba(...)` style soft shadows.
- **Borders:** 1–2px solid `--ink-100` or `--bureau-60`. Heavy and visible.
- **Texture:** Use `.tex-grain` and `.tex-scanlines` utility classes for paper/CRT atmosphere on hero surfaces. Don't apply to small elements.
- **Motion:** `--ease-stamp` for slam-down stamps, `--ease-snap` for everything else. Durations: `--d-fast` (140ms) for hover, `--d-base` (220ms) for transitions, `--d-stamp` (180ms) for stamp slams.

## Sprite usage

All 35 cosmetic sprites are pre-rendered PNGs at 4× their native pixel size with sepia + grain baked in. They are atomic — don't tint them, don't add filters, don't modify them. **Always render with pixelated scaling:**

```css
.sprite, img.sprite {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
```

### Sprite catalogue

| Prefix | Count | Output px | Aspect | Use |
|--------|-------|-----------|--------|-----|
| `av_*` | 5 | 64×64   | 1:1 | Player avatar in banner |
| `cb_*` | 5 | 320×448 | 5:7 | Card back (deck, opponent hand) |
| `cf_*` | 5 | 320×448 | 5:7 | Card face style (one example card per style) |
| `bn_*` | 5 | 720×180 | 4:1 | Frame around player avatar + name |
| `tf_*` | 5 | 600×360 | 5:3 | Game-table felt background |
| `as_*` | 5 | 600×240 | 5:2 | Action stamp overlay (Take/Pass/Bita/Beat/Durak) |
| `em_*` | 5 | 320×320 | 1:1 | In-game emote sticker |

Rarity per category: 3 common, 1 rare, 1 epic. See `mockups/cosmetics-catalogue.html` for IDs and names.

### Important note on card faces

`cf_*.png` is **one example card per style** (the K♠ for showcase). To ship a real face deck, the procedural renderers must be re-run for all 13 ranks × 4 suits per face style. **Do not** crop or hack the existing PNGs to fake other ranks. If a full face set is needed, ask before generating.

### Common usage patterns

**Avatar inside a banner frame:**
```html
<div class="player-banner">
  <img class="sprite" src="design-system/sprites/bn_folk.png" alt="">
  <img class="sprite avatar" src="design-system/sprites/av_fox.png" alt="">
  <span class="name">Player</span>
</div>
```

**Table felt as background:**
```css
.table {
  background: url(design-system/sprites/tf_kremlin.png) center/cover;
  image-rendering: pixelated;
}
```

**Action stamp slam (use `--ease-stamp`):**
```css
.stamp-overlay {
  animation: slam var(--d-stamp) var(--ease-stamp);
}
@keyframes slam {
  from { transform: scale(2.4) rotate(-8deg); opacity: 0; }
  to   { transform: scale(1)   rotate(-3deg); opacity: 1; }
}
```

## Component port checklist

When porting `components/Components.jsx` to your framework:

- `Button` — 4 variants: primary (red), secondary (bureau), ghost, success, warning. Always uppercase label, `--font-display`, hard `--sh-paper` shadow on primary/success/warning. Pressed state uses `--sh-press` (inset).
- `Stamp` — Tilted (-3° to -8°) box with thick `--bw-stamp` border, `--sh-glow-stamp` halo, uppercase display text.
- `Pill` — Status indicator. Tones: `online` (green dot), `away` (ochre), `offline` (gray), `info` (teal). Never used as a button.
- `PlayingCard` — 96×128 default. Paper background, ink border, suit color from `--suit-red` / `--suit-black`. Trump (`kozyr`) gets `--ochre` ring. Beaten (`bita`) gets `--paper-80` desaturated bg.
- `RankBadge` — Roman numeral on stamp-style badge. Color escalates by tier.
- `TopBar` / `BottomKeyHints` — Persistent chrome. Top bar = bureau panel with logo + currency + profile. Bottom = mono-font keybind chips.

Match the visual structure exactly. The internal logic (state, events) can be reshaped freely for your framework.

## When to deviate

You shouldn't, generally. But if you must add a new color, font, or component:

1. First check whether an existing token covers it. (90% of the time it does.)
2. If genuinely new, propose it as an addition to `tokens/colors_and_type.css` and explain the gap. Do not introduce one-off values in component code.
3. New components should mirror the existing aesthetic — sharp corners, hard shadows, uppercase display type, restricted palette.

## Anti-patterns (do NOT do these)

- ❌ `border-radius: 12px` on cards or buttons
- ❌ `box-shadow: 0 4px 24px rgba(0,0,0,.2)` (soft glassmorphism)
- ❌ Linear gradients on backgrounds (felts and stamps are the only exception, and those are baked into the sprites)
- ❌ Emoji in UI labels
- ❌ Sans-serif body text (use `--font-typewriter`)
- ❌ Hex colors in component code (use tokens)
- ❌ Adding a 5th typeface
- ❌ Tinting/filtering sprites (use a different sprite or request a new render)
- ❌ Pure `#000` or `#fff` (use `--ink-100` / `--paper-100`)
- ❌ `image-rendering: auto` on sprite `<img>` tags (will blur)

## Reference mockups by use case

| Building... | Open in browser |
|---|---|
| Whole app shell, navigation flow | `mockups/ui-kit-shell.html` |
| Game table layout, player banners, card play | `mockups/table-hifi.html`, `mockups/table-hifi-v2.html` |
| Structural / wireframe pass | `mockups/wireframe-table.html` |
| Cosmetics inventory, shop, unlock screens | `mockups/cosmetics-catalogue.html` |

## Questions an agent should ask before generating

- Which screen am I building? (Match the closest mockup.)
- Does this introduce new tokens or just reuse existing? (Should be reusing.)
- What font role does this text play? (Display, typewriter, pixel, mono — pick one.)
- Is this a sprite-able cosmetic? (If yes, use a `sprites/` PNG, don't draw it.)
- Does the host framework have established patterns I should follow over these JSX components? (Yes — match host conventions for state/events; copy only the visual styling.)
