import { useRef } from 'react';
import { fanPositions } from '../game/layout';
import type { Card as CardData, Suit } from '@durak/shared';
import { Card, CARD_WIDTH, CARD_HEIGHT } from './Card';
import { usePulseAlpha } from '../hooks/usePulseAlpha';

const cardKey = (c: CardData): string => `${c.rank}|${c.suit}`;

interface HandProps {
  readonly cards: readonly CardData[];
  readonly x: number;
  readonly y: number;
  readonly areaWidth: number;
  readonly trump: Suit;
  readonly selectedIndex?: number;
  readonly hoveredIndex?: number;
  readonly legalCardKeys?: ReadonlySet<string>;
  /** cf_* sprite id for the local player's card-face texture. */
  readonly frontSpriteId?: string;
  /** Stage-coordinate origin of the talon (top-left). When provided, newly-
   *  added cards animate in from this point so draws read as "card flies
   *  out of the deck into your hand". */
  readonly talonOrigin?: { readonly x: number; readonly y: number };
  readonly onCardClick?: (index: number) => void;
  readonly onCardHover?: (index: number | null) => void;
}

export function Hand({
  cards,
  x,
  y,
  areaWidth,
  trump,
  selectedIndex,
  hoveredIndex,
  legalCardKeys,
  frontSpriteId,
  talonOrigin,
  onCardClick,
  onCardHover,
}: HandProps) {
  const positions = fanPositions(cards.length, areaWidth);
  const pulseAlpha = usePulseAlpha(1000, 0.88, 1.0);

  // Track which card keys we've already mounted so newly-drawn cards can
  // animate in from the talon while existing cards stay put. First render
  // is treated as "all already present" — no entry storm at game start.
  const seenRef = useRef<Set<string> | null>(null);
  const isFirstRender = seenRef.current === null;
  if (seenRef.current === null) seenRef.current = new Set();
  const seen = seenRef.current;
  const newKeys = new Set<string>();
  if (!isFirstRender) {
    for (const c of cards) {
      const k = cardKey(c);
      if (!seen.has(k)) newKeys.add(k);
    }
  }
  // Update tracker for next render.
  const nextSeen = new Set<string>();
  for (const c of cards) nextSeen.add(cardKey(c));
  seenRef.current = nextSeen;

  return (
    <pixiContainer x={x} y={y}>
      {cards.map((c, i) => {
        const pos = positions[i];
        if (!pos) return null;
        const legal = legalCardKeys ? legalCardKeys.has(cardKey(c)) : true;
        const key = cardKey(c);
        const entryFrom =
          talonOrigin && newKeys.has(key)
            ? {
                // Talon top-left → card top-left, in Hand-local coords.
                dx: talonOrigin.x - x - pos.x,
                dy: talonOrigin.y - y,
                delay: Math.min(0.18, i * 0.04),
              }
            : undefined;
        return (
          <Card
            key={`${c.rank}-${c.suit}`}
            card={c}
            x={pos.x}
            y={0}
            selected={selectedIndex === i}
            hover={hoveredIndex === i}
            legal={legal}
            alphaScale={legal ? pulseAlpha : 1}
            trump={c.suit === trump}
            {...(frontSpriteId && { frontSpriteId })}
            {...(entryFrom && { entryFrom })}
            {...(onCardClick && {
              onClick: () => {
                onCardClick(i);
              },
            })}
            {...(onCardHover && {
              onPointerEnter: () => {
                onCardHover(i);
              },
              onPointerLeave: () => {
                onCardHover(null);
              },
            })}
          />
        );
      })}
    </pixiContainer>
  );
}

export { CARD_WIDTH, CARD_HEIGHT };
