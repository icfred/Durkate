import { CARD_WIDTH, Card as CardSprite } from './Card';
import { DEFENSE_OFFSET_X, DEFENSE_OFFSET_Y, fanPositions, TABLE_SLOT_GAP } from '../game/layout';
import type { TableSlot } from '@durak/shared';

const OUTLINE_BEATS = 0x4caf50;
const OUTLINE_FAILS = 0xe5484d;

interface TableProps {
  readonly slots: readonly TableSlot[];
  readonly x: number;
  readonly y: number;
  readonly areaWidth: number;
  readonly focusedAttackIndex?: number;
  readonly focusedTargetState?: 'beats' | 'fails' | null;
}

export function Table({
  slots,
  x,
  y,
  areaWidth,
  focusedAttackIndex,
  focusedTargetState,
}: TableProps) {
  const slotWidth = CARD_WIDTH + TABLE_SLOT_GAP;
  const totalWidth = Math.min(areaWidth, slots.length * slotWidth);
  const positions = fanPositions(slots.length, totalWidth);

  return (
    <pixiContainer x={x} y={y}>
      {slots.map((slot, i) => {
        const pos = positions[i];
        if (!pos) return null;
        const focused = focusedAttackIndex === i;
        const overrideColor =
          focused && focusedTargetState === 'beats'
            ? OUTLINE_BEATS
            : focused && focusedTargetState === 'fails'
              ? OUTLINE_FAILS
              : undefined;
        return (
          <pixiContainer key={i} x={pos.x} y={0}>
            <CardSprite
              card={slot.attack}
              x={0}
              y={0}
              hover={focused && !slot.defense}
              {...(overrideColor !== undefined && { outlineOverride: overrideColor })}
            />
            {slot.defense && (
              <CardSprite card={slot.defense} x={DEFENSE_OFFSET_X} y={DEFENSE_OFFSET_Y} />
            )}
          </pixiContainer>
        );
      })}
    </pixiContainer>
  );
}
