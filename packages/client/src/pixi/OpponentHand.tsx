import { fanPositions, OPPONENT_HAND_AREA_WIDTH } from '../game/layout';
import { Card } from './Card';

interface OpponentHandProps {
  readonly cardCount: number;
  readonly x: number;
  readonly y: number;
}

export function OpponentHand({ cardCount, x, y }: OpponentHandProps) {
  const positions = fanPositions(cardCount, OPPONENT_HAND_AREA_WIDTH);
  return (
    <pixiContainer x={x} y={y}>
      {positions.map((pos, i) => (
        <Card key={i} card={undefined} x={pos.x} y={0} />
      ))}
    </pixiContainer>
  );
}
