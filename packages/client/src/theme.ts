export const theme = {
  color: {
    bg: 0x0e0e14,
    surface: 0x16161e,
    panel: 0x2a2a40,
    panelHover: 0x404060,
    panelDisabled: 0x1d1d28,
    border: 0x404060,
    text: 0xddddee,
    textDim: 0x808090,

    cardFace: 0xfafaf2,
    cardBack: 0x2a2a3a,
    cardBackPattern: 0x404068,
    cardOutlineDefault: 0xc0c0c0,
    cardOutlineHover: 0xa0a0a0,
    cardOutlineSelected: 0x4a90e2,

    suitRed: 0xc83232,
    suitBlack: 0x202020,

    accentYou: 0x4caf50,
    accentOpponent: 0xc83232,
    accentNeutral: 0x808090,

    targetBeats: 0x4caf50,
    targetFails: 0xe5484d,

    trumpHighlight: 0xffd866,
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
