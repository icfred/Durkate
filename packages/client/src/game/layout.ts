import { CARD_WIDTH, CARD_HEIGHT } from '../pixi/Card';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const HAND_Y = CANVAS_HEIGHT - CARD_HEIGHT - 30;
export const HAND_AREA_WIDTH = 800;
export const HAND_AREA_X = (CANVAS_WIDTH - HAND_AREA_WIDTH) / 2;

export const OPPONENT_HAND_Y = 20;
export const OPPONENT_HAND_AREA_WIDTH = 600;
export const OPPONENT_HAND_AREA_X = (CANVAS_WIDTH - OPPONENT_HAND_AREA_WIDTH) / 2;

export const TABLE_Y = 240;
export const TABLE_AREA_WIDTH = 720;
export const TABLE_AREA_X = (CANVAS_WIDTH - TABLE_AREA_WIDTH) / 2;
export const TABLE_SLOT_GAP = 12;
export const DEFENSE_OFFSET_X = 20;
export const DEFENSE_OFFSET_Y = 20;

export const TALON_X = 40;
export const TALON_Y = 200;

export const DISCARD_X = CANVAS_WIDTH - CARD_WIDTH - 60;
export const DISCARD_Y = 200;

export interface FanPosition {
  readonly x: number;
}

/**
 * Distribute `count` cards across `totalWidth`, centered, with overlap when needed.
 * Returns the x-offset for each card relative to the area's left edge.
 */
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
