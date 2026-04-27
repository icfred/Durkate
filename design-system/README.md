# Durak Design System

> **For Claude Code:** This folder is the source of truth for Durak's visual language. Read [`CLAUDE.md`](./CLAUDE.md) before making any UI changes.

A self-contained design system for the Durak online card game. Drop this folder into your repo at any path (root, `/design-system`, `/docs/design`, wherever) and reference it from your client code.

## What's in here

```
design-system/
├── CLAUDE.md                 ← READ THIS FIRST. Rules + recipes for AI agents.
├── README.md                 ← This file. Human overview.
├── tokens/
│   └── colors_and_type.css   ← All design tokens. Single source of truth.
├── sprites/                  ← 35 cosmetic PNGs (avatars, card backs/faces, banners, felts, stamps, emotes)
├── components/               ← React/JSX reference components (Button, Stamp, Card, etc.)
└── mockups/                  ← Hi-fi HTML mockups. Open in a browser to see target visuals.
    ├── ui-kit-shell.html       — full app walkthrough (login → lobby → table → end)
    ├── table-hifi.html         — game table at 1280×720
    ├── table-hifi-v2.html      — alt table layout
    ├── wireframe-table.html    — low-fi structural reference
    └── cosmetics-catalogue.html — all 35 sprites with IDs and rarity
```

## Aesthetic in one sentence

Soviet-era bureaucratic dossier meets pixel-art arcade — washed paper, sooty ink, oxidised reds, hard-stamped corners, no gradients, no rounded corners beyond 4px, no drop shadows beyond `2px 2px 0` ink offsets.

## Quick start (web client)

```html
<link rel="stylesheet" href="design-system/tokens/colors_and_type.css">
<body class="durak">
  <h1 class="t-h1">Durak</h1>
  <img class="sprite" src="design-system/sprites/av_fox.png" width="64" height="64">
</body>
```

The `.durak` class scope activates the typography + background defaults. All tokens are CSS custom properties under `:root` — use them everywhere instead of hard-coding colors.

## License / ownership

Internal asset pack for the Durak project. Not for redistribution.
