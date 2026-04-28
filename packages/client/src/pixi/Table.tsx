import { useEffect, useRef } from 'react';
import type { Container } from 'pixi.js';
import gsap from 'gsap';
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
  /** cf_* sprite for the round attacker's card-face texture. Applied to
   *  every attack card on the table. */
  readonly attackerFrontSpriteId?: string;
  /** cf_* sprite for the round defender's card-face texture. Applied to
   *  every defense card on the table. */
  readonly defenderFrontSpriteId?: string;
  /** When set, renders these captured slots inside an animated wrapper that
   *  tweens to (dx, dy) with alpha→0 over the resolution window. Used so the
   *  player sees the table cards fly to the bita / picked-up direction
   *  instead of just snapping empty. */
  readonly flight?: {
    readonly slots: readonly TableSlot[];
    readonly dx: number;
    readonly dy: number;
    readonly key: number;
  } | null;
}

interface SlotProps {
  readonly slot: TableSlot;
  readonly x: number;
  readonly trump: Suit;
  readonly focused: boolean;
  readonly overrideColor?: number;
  readonly attackerFrontSpriteId?: string;
  readonly defenderFrontSpriteId?: string;
}

function TableSlotView({
  slot,
  x,
  trump,
  focused,
  overrideColor,
  attackerFrontSpriteId,
  defenderFrontSpriteId,
}: SlotProps) {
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
        {...(attackerFrontSpriteId && { frontSpriteId: attackerFrontSpriteId })}
        {...(overrideColor !== undefined && { outlineOverride: overrideColor })}
      />
      {slot.defense && (
        <CardSprite
          card={slot.defense}
          x={theme.layout.defenseOffsetX}
          y={theme.layout.defenseOffsetY}
          trump={slot.defense.suit === trump}
          {...(defenderFrontSpriteId && { frontSpriteId: defenderFrontSpriteId })}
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
  attackerFrontSpriteId,
  defenderFrontSpriteId,
  flight,
}: TableProps) {
  const flightRef = useRef<Container>(null);
  useEffect(() => {
    const t = flightRef.current;
    if (!t || !flight) return;
    gsap.killTweensOf(t);
    t.x = 0;
    t.y = 0;
    t.alpha = 1;
    const tween = gsap.to(t, {
      x: flight.dx,
      y: flight.dy,
      alpha: 0,
      duration: 0.5,
      ease: 'power2.in',
    });
    return () => {
      tween.kill();
    };
  }, [flight?.key]);

  const visibleSlots = flight ? flight.slots : slots;
  const slotWidth = CARD_WIDTH + theme.layout.tableSlotGap;
  const totalWidth = Math.min(areaWidth, visibleSlots.length * slotWidth);
  const positions = fanPositions(visibleSlots.length, totalWidth);

  const content = visibleSlots.map((slot, i) => {
    const pos = positions[i];
    if (!pos) return null;
    const focused = !flight && focusedAttackIndex === i;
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
        {...(attackerFrontSpriteId && { attackerFrontSpriteId })}
        {...(defenderFrontSpriteId && { defenderFrontSpriteId })}
        {...(overrideColor !== undefined && { overrideColor })}
      />
    );
  });

  return (
    <pixiContainer x={x} y={y}>
      {flight ? (
        <pixiContainer ref={flightRef}>{content}</pixiContainer>
      ) : (
        content
      )}
    </pixiContainer>
  );
}
