/**
 * Pixi-side color palette. Mirrors the design-system tokens
 * (`design-system/tokens/colors_and_type.css`) — keep these in sync if the
 * tokens change. Pixi takes hex numbers, so we restate them here.
 */
export const theme = {
  color: {
    // Bureau / felt — page surfaces.
    bg: 0x131410, // --bureau-90
    surface: 0x243730, // --felt-90 (the table's main canvas backdrop)
    panel: 0x1d1f19, // --bureau-80
    panelHover: 0x3a3d31, // --bureau-60
    panelDisabled: 0x131410,
    border: 0x3a3d31, // --bureau-60
    text: 0xe3d8bd, // --paper-90
    textDim: 0x8a8170, // --fg3

    // Cards: paper face, ink-stamped back, ink outlines.
    cardFace: 0xefe6d2, // --paper-100
    cardBack: 0x7a2620, // --stamp-red-dark
    cardBackPattern: 0xb13a30, // --stamp-red
    cardOutlineDefault: 0x1a1612, // --ink-100
    cardOutlineHover: 0x574d3c, // --ink-70
    cardOutlineSelected: 0xc89a3a, // --ochre

    // Suits — desaturated stamp red + ink black.
    suitRed: 0xa83026, // --suit-red
    suitBlack: 0x1a1612, // --suit-black

    // Player accents — keep tonal but within palette.
    accentYou: 0x6b8a3a, // --approve-green
    accentOpponent: 0xb13a30, // --stamp-red
    accentNeutral: 0x7a6e57, // --ink-60

    // Move-target highlights.
    targetBeats: 0x6b8a3a, // --approve-green
    targetFails: 0xb13a30, // --stamp-red

    // Trump glow — propaganda ochre.
    trumpHighlight: 0xc89a3a, // --ochre
  },
  card: {
    width: 80,
    height: 120,
    radius: 8,
    illegalAlpha: 0.4,
  },
  layout: {
    sidePadding: 40,
    topPadding: 24,
    tableSlotGap: 12,
    defenseOffsetX: 20,
    defenseOffsetY: 20,
  },
  /** GSAP durations are in seconds. */
  duration: {
    snap: 0.18,
    medium: 0.3,
    slow: 0.5,
    pulseLoop: 1.0,
  },
  ease: {
    out: 'power2.out',
    inOut: 'power2.inOut',
    bounce: 'back.out(1.4)',
    sineInOut: 'sine.inOut',
  },
} as const;

export type Theme = typeof theme;
