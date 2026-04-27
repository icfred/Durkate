import { fanPositions } from '../game/layout';
import type { Card as CardData, Suit } from '@durak/shared';
import { Card } from './Card';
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
  onCardClick,
  onCardHover,
}: HandProps) {
  const positions = fanPositions(cards.length, areaWidth);
  const pulseAlpha = usePulseAlpha(1000, 0.88, 1.0);

  return (
    <pixiContainer x={x} y={y}>
      {cards.map((c, i) => {
        const pos = positions[i];
        if (!pos) return null;
        const legal = legalCardKeys ? legalCardKeys.has(cardKey(c)) : true;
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
