import { fanPositions } from '../game/layout';
import { Card } from './Card';

interface OpponentHandProps {
  readonly cardCount: number;
  readonly x: number;
  readonly y: number;
  readonly areaWidth: number;
  /** cb_* sprite id for the opponent's card-back texture. */
  readonly backSpriteId?: string;
}

export function OpponentHand({
  cardCount,
  x,
  y,
  areaWidth,
  backSpriteId,
}: OpponentHandProps) {
  const positions = fanPositions(cardCount, areaWidth);
  return (
    <pixiContainer x={x} y={y}>
      {positions.map((pos, i) => (
        <Card
          key={i}
          card={undefined}
          x={pos.x}
          y={0}
          {...(backSpriteId && { backSpriteId })}
        />
      ))}
    </pixiContainer>
  );
}
