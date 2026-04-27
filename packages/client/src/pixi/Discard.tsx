import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import { CARD_HEIGHT, CARD_WIDTH, Card } from './Card';
import { theme } from '../theme';

interface DiscardProps {
  readonly count: number;
  readonly x: number;
  readonly y: number;
}

const STACK_OFFSET = 1;

export function Discard({ count, x, y }: DiscardProps) {
  const stackBacks = Math.min(8, count);

  const drawCount = useCallback((g: Graphics) => {
    g.clear();
    g.roundRect(0, 0, CARD_WIDTH, 24, 4)
      .fill({ color: 0x000000, alpha: 0.55 })
      .stroke({ color: 0xffffff, alpha: 0.125, width: 1 });
  }, []);

  return (
    <pixiContainer x={x} y={y}>
      {count === 0 ? (
        <pixiGraphics
          draw={(g) => {
            g.clear();
            g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, theme.card.radius).stroke({
              color: theme.color.border,
              width: 1,
            });
          }}
        />
      ) : (
        Array.from({ length: stackBacks }).map((_, i) => (
          <Card key={i} card={undefined} x={i * STACK_OFFSET} y={i * STACK_OFFSET} />
        ))
      )}
      <pixiContainer x={0} y={CARD_HEIGHT + 8}>
        <pixiGraphics draw={drawCount} />
        <pixiText
          text={`discard: ${count.toString()}`}
          x={CARD_WIDTH / 2}
          y={12}
          anchor={0.5}
          style={{ fontSize: 12, fill: theme.color.text }}
        />
      </pixiContainer>
    </pixiContainer>
  );
}
