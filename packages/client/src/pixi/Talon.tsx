import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import { CARD_HEIGHT, CARD_WIDTH, Card } from './Card';
import type { Card as CardData } from '@durak/shared';

interface TalonProps {
  readonly count: number;
  readonly trumpCard: CardData;
  readonly x: number;
  readonly y: number;
}

const STACK_OFFSET = 1;

export function Talon({ count, trumpCard, x, y }: TalonProps) {
  // The trump card peeks out at the bottom-right of the stack: rotated 90 deg behind
  // a face-down stack representing the rest of the talon.
  const stackHeight = Math.min(8, count); // visual stack capped
  const stackBacks = Math.max(0, count - 1); // -1 because trump is the bottom card

  const drawCount = useCallback((g: Graphics) => {
    g.clear();
    g.roundRect(0, 0, CARD_WIDTH, 24, 4)
      .fill({ color: 0x000000, alpha: 0.55 })
      .stroke({ color: 0xffffff, alpha: 0.125, width: 1 });
  }, []);

  return (
    <pixiContainer x={x} y={y}>
      {/* Trump card peeks out, rotated 90deg behind the stack */}
      {count > 0 && (
        <pixiContainer
          x={CARD_WIDTH / 2}
          y={CARD_HEIGHT / 2}
          angle={90}
          pivot={{ x: CARD_WIDTH / 2, y: CARD_HEIGHT / 2 }}
        >
          <Card card={trumpCard} x={0} y={0} />
        </pixiContainer>
      )}
      {/* Face-down stack on top of the trump card */}
      {Array.from({ length: Math.min(stackHeight, stackBacks) }).map((_, i) => (
        <Card key={i} card={undefined} x={i * STACK_OFFSET + 20} y={i * STACK_OFFSET} />
      ))}
      {/* Talon-empty state: just shows the trump suit indicator (the trump card itself stays
          face-up at the bottom in some rule variants; here we just show nothing extra). */}
      {count > 0 && (
        <pixiContainer x={0} y={CARD_HEIGHT + 8}>
          <pixiGraphics draw={drawCount} />
          <pixiText
            text={`talon: ${count.toString()}`}
            x={CARD_WIDTH / 2}
            y={12}
            anchor={0.5}
            style={{ fontSize: 12, fill: 0xffffff }}
          />
        </pixiContainer>
      )}
    </pixiContainer>
  );
}
