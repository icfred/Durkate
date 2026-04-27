import { fanPositions, HAND_AREA_WIDTH } from '../game/layout';
import type { Card as CardData } from '@durak/shared';
import { Card } from './Card';

interface HandProps {
  readonly cards: readonly CardData[];
  readonly x: number;
  readonly y: number;
  readonly selectedIndex?: number;
  readonly hoveredIndex?: number;
  readonly onCardClick?: (index: number) => void;
  readonly onCardHover?: (index: number | null) => void;
}

export function Hand({
  cards,
  x,
  y,
  selectedIndex,
  hoveredIndex,
  onCardClick,
  onCardHover,
}: HandProps) {
  const positions = fanPositions(cards.length, HAND_AREA_WIDTH);
  return (
    <pixiContainer x={x} y={y}>
      {cards.map((c, i) => {
        const pos = positions[i];
        if (!pos) return null;
        return (
          <Card
            key={`${c.rank}-${c.suit}`}
            card={c}
            x={pos.x}
            y={0}
            selected={selectedIndex === i}
            hover={hoveredIndex === i}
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
