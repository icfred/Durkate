import { useRef } from 'react';
import type { Container } from 'pixi.js';
import { CARD_WIDTH, Card as CardSprite } from './Card';
import { fanPositions } from '../game/layout';
import type { Suit, TableSlot } from '@durak/shared';
import { theme } from '../theme';
import { useGsapEntry } from '../hooks/useGsap';

interface TableProps {
  readonly slots: readonly TableSlot[];
  readonly x: number;
  readonly y: number;
  readonly areaWidth: number;
  readonly trump: Suit;
  readonly focusedAttackIndex?: number;
  readonly focusedTargetState?: 'beats' | 'fails' | null;
}

interface SlotProps {
  readonly slot: TableSlot;
  readonly x: number;
  readonly trump: Suit;
  readonly focused: boolean;
  readonly overrideColor?: number;
}

function TableSlotView({ slot, x, trump, focused, overrideColor }: SlotProps) {
  const ref = useRef<Container>(null);
  useGsapEntry(ref, {
    fromScale: 1.6,
    toScale: 1,
    duration: 0.18,
    ease: 'power3.out',
  });

  return (
    <pixiContainer ref={ref} x={x} y={0}>
      <CardSprite
        card={slot.attack}
        x={0}
        y={0}
        hover={focused && !slot.defense}
        trump={slot.attack.suit === trump}
        beaten={Boolean(slot.defense)}
        {...(overrideColor !== undefined && { outlineOverride: overrideColor })}
      />
      {slot.defense && (
        <CardSprite
          card={slot.defense}
          x={theme.layout.defenseOffsetX}
          y={theme.layout.defenseOffsetY}
          trump={slot.defense.suit === trump}
        />
      )}
    </pixiContainer>
  );
}

export function Table({
  slots,
  x,
  y,
  areaWidth,
  trump,
  focusedAttackIndex,
  focusedTargetState,
}: TableProps) {
  const slotWidth = CARD_WIDTH + theme.layout.tableSlotGap;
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
            ? theme.color.targetBeats
            : focused && focusedTargetState === 'fails'
              ? theme.color.targetFails
              : undefined;
        return (
          <TableSlotView
            key={`${slot.attack.rank}-${slot.attack.suit}`}
            slot={slot}
            trump={trump}
            x={pos.x}
            focused={focused}
            {...(overrideColor !== undefined && { overrideColor })}
          />
        );
      })}
    </pixiContainer>
  );
}
