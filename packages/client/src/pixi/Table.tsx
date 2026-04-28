import { useEffect, useRef } from 'react';
import type { Container } from 'pixi.js';
import gsap from 'gsap';
import { CARD_HEIGHT, CARD_WIDTH, Card as CardSprite } from './Card';
import { fanPositions } from '../game/layout';
import type { Suit, TableSlot } from '@durak/shared';
import { theme } from '../theme';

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
  /** cb_* sprite for the attacker's card-back. Used as the face-down sprite
   *  during the flip-on-mount reveal animation. */
  readonly attackerBackSpriteId?: string;
  /** cb_* sprite for the defender's card-back. Used as the face-down sprite
   *  during the flip-on-mount reveal animation. */
  readonly defenderBackSpriteId?: string;
  /** When set, renders these captured slots inside an animated wrapper that
   *  tweens toward (targetX, targetY) in stage coords, with alpha→0 over the
   *  resolution window. Used so the player sees the table cards fly to the
   *  bita / picked-up direction instead of just snapping empty. */
  readonly flight?: {
    readonly slots: readonly TableSlot[];
    readonly targetX: number;
    readonly targetY: number;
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
  readonly attackerBackSpriteId?: string;
  readonly defenderBackSpriteId?: string;
  /** When false, skip the per-card flip-from-back reveal — used while the
   *  slot is being rendered inside the flight wrapper for a take/bita
   *  animation, so the cards don't re-flip while flying. */
  readonly flipOnMount?: boolean;
}

function TableSlotView({
  slot,
  x,
  trump,
  focused,
  overrideColor,
  attackerFrontSpriteId,
  defenderFrontSpriteId,
  attackerBackSpriteId,
  defenderBackSpriteId,
  flipOnMount = true,
}: SlotProps) {
  return (
    <pixiContainer x={x} y={0}>
      <CardSprite
        card={slot.attack}
        x={0}
        y={0}
        hover={focused && !slot.defense}
        trump={slot.attack.suit === trump}
        beaten={Boolean(slot.defense)}
        {...(attackerFrontSpriteId && { frontSpriteId: attackerFrontSpriteId })}
        {...(flipOnMount && attackerBackSpriteId && { flipFromBack: attackerBackSpriteId })}
        {...(overrideColor !== undefined && { outlineOverride: overrideColor })}
      />
      {slot.defense && (
        <CardSprite
          card={slot.defense}
          x={theme.layout.defenseOffsetX}
          y={theme.layout.defenseOffsetY}
          trump={slot.defense.suit === trump}
          {...(defenderFrontSpriteId && { frontSpriteId: defenderFrontSpriteId })}
          {...(flipOnMount && defenderBackSpriteId && { flipFromBack: defenderBackSpriteId })}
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
  attackerBackSpriteId,
  defenderBackSpriteId,
  flight,
}: TableProps) {
  const visibleSlots = flight ? flight.slots : slots;
  const slotWidth = CARD_WIDTH + theme.layout.tableSlotGap;
  const totalWidth = Math.min(areaWidth, visibleSlots.length * slotWidth);
  const positions = fanPositions(visibleSlots.length, totalWidth);

  // Convert the absolute target to a local offset for the flight wrapper.
  // The card pile's visual center lives at (x + totalWidth/2, y + CARD_HEIGHT/2)
  // in stage coords; tweening the wrapper by (dx, dy) shifts that center
  // toward the target.
  const flightDx = flight ? flight.targetX - x - totalWidth / 2 : 0;
  const flightDy = flight ? flight.targetY - y - CARD_HEIGHT / 2 : 0;
  const flightRef = useRef<Container>(null);
  useEffect(() => {
    const t = flightRef.current;
    if (!t || !flight) return;
    gsap.killTweensOf(t);
    t.x = 0;
    t.y = 0;
    t.alpha = 1;
    const tween = gsap.to(t, {
      x: flightDx,
      y: flightDy,
      alpha: 0,
      duration: 0.5,
      ease: 'power2.in',
    });
    return () => {
      tween.kill();
    };
    // Tween once per round event; layout offsets are read at run time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flight?.key]);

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
        flipOnMount={!flight}
        {...(attackerFrontSpriteId && { attackerFrontSpriteId })}
        {...(defenderFrontSpriteId && { defenderFrontSpriteId })}
        {...(attackerBackSpriteId && { attackerBackSpriteId })}
        {...(defenderBackSpriteId && { defenderBackSpriteId })}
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
