import { CARD_HEIGHT, CARD_WIDTH } from '../pixi/Card';

export const TABLE_SLOT_GAP = 12;
export const DEFENSE_OFFSET_X = 20;
export const DEFENSE_OFFSET_Y = 20;

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly hand: { x: number; y: number; areaWidth: number };
  readonly opponentHand: { x: number; y: number; areaWidth: number };
  readonly table: { x: number; y: number; areaWidth: number };
  readonly talon: { x: number; y: number };
  readonly discard: { x: number; y: number };
  readonly phaseBadge: { x: number; y: number };
  readonly clockDisplay: { x: number; y: number };
  readonly buttonRow: { x: number; y: number };
  readonly sortFlash: { x: number; y: number };
}

const SIDE_PADDING = 40;
// Reserved for the HTML banner strip rendered above the canvas.
const BANNER_STRIP_HEIGHT = 96;

export const computeLayout = (width: number, height: number): Layout => {
  const handAreaWidth = Math.max(CARD_WIDTH * 2, width * 0.7);
  const opponentAreaWidth = Math.max(CARD_WIDTH * 2, width * 0.5);
  const tableAreaWidth = Math.max(CARD_WIDTH * 2, width * 0.6);
  const handAreaX = (width - handAreaWidth) / 2;
  const opponentAreaX = (width - opponentAreaWidth) / 2;
  const tableAreaX = (width - tableAreaWidth) / 2;

  const handY = height - CARD_HEIGHT - 36;
  // Opponent hand is hidden in 1v1 (the banner shows the count instead).
  // Keep the field non-zero so callers don't crash if they read it.
  const opponentY = BANNER_STRIP_HEIGHT;
  const tableY = (handY + BANNER_STRIP_HEIGHT + CARD_HEIGHT) / 2 - CARD_HEIGHT / 2;
  const sideY = tableY;

  return {
    width,
    height,
    hand: { x: handAreaX, y: handY, areaWidth: handAreaWidth },
    opponentHand: { x: opponentAreaX, y: opponentY, areaWidth: opponentAreaWidth },
    table: { x: tableAreaX, y: tableY, areaWidth: tableAreaWidth },
    talon: { x: SIDE_PADDING, y: sideY },
    discard: { x: width - SIDE_PADDING - CARD_WIDTH, y: sideY },
    phaseBadge: { x: width / 2, y: BANNER_STRIP_HEIGHT + 4 },
    clockDisplay: { x: width / 2, y: BANNER_STRIP_HEIGHT + 60 },
    buttonRow: { x: width - SIDE_PADDING, y: handY - 48 },
    sortFlash: { x: width / 2, y: handY - 36 },
  };
};

export interface FanPosition {
  readonly x: number;
}

export const fanPositions = (
  count: number,
  totalWidth: number,
  cardWidth = CARD_WIDTH,
): FanPosition[] => {
  if (count <= 0) return [];
  if (count === 1) return [{ x: (totalWidth - cardWidth) / 2 }];
  const maxStep = cardWidth + 8;
  const naturalStep = (totalWidth - cardWidth) / (count - 1);
  const step = Math.min(maxStep, naturalStep);
  const used = step * (count - 1) + cardWidth;
  const startX = (totalWidth - used) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: startX + i * step }));
};
