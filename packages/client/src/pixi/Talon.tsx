import { useCallback, useRef } from 'react';
import type { Container, Graphics } from 'pixi.js';
import { CARD_HEIGHT, CARD_WIDTH, Card } from './Card';
import type { Card as CardData } from '@durak/shared';
import { theme } from '../theme';
import { useGsapPulse } from '../hooks/useGsap';

interface TalonProps {
  readonly count: number;
  readonly trumpCard: CardData;
  readonly x: number;
  readonly y: number;
}

const STACK_OFFSET = 1;

export function Talon({ count, trumpCard, x, y }: TalonProps) {
  const trumpRef = useRef<Container>(null);
  useGsapPulse(trumpRef, {
    minAlpha: 0.85,
    maxAlpha: 1,
    duration: theme.duration.pulseLoop * 1.6,
  });

  const stackBacks = Math.max(0, count - 1);
  const stackHeight = Math.min(8, count);

  const drawCount = useCallback((g: Graphics) => {
    g.clear();
    g.roundRect(0, 0, CARD_WIDTH, 24, 4)
      .fill({ color: 0x000000, alpha: 0.55 })
      .stroke({ color: 0xffffff, alpha: 0.125, width: 1 });
  }, []);

  return (
    <pixiContainer x={x} y={y}>
      {count > 0 && (
        <pixiContainer
          ref={trumpRef}
          x={CARD_WIDTH / 2}
          y={CARD_HEIGHT / 2}
          angle={90}
          pivot={{ x: CARD_WIDTH / 2, y: CARD_HEIGHT / 2 }}
        >
          <Card card={trumpCard} x={0} y={0} outlineOverride={theme.color.trumpHighlight} />
        </pixiContainer>
      )}
      {Array.from({ length: Math.min(stackHeight, stackBacks) }).map((_, i) => (
        <Card key={i} card={undefined} x={i * STACK_OFFSET + 20} y={i * STACK_OFFSET} />
      ))}
      {count > 0 && (
        <pixiContainer x={0} y={CARD_HEIGHT + 8}>
          <pixiGraphics draw={drawCount} />
          <pixiText
            text={`talon: ${count.toString()}`}
            x={CARD_WIDTH / 2}
            y={12}
            anchor={0.5}
            style={{ fontSize: 12, fill: theme.color.text }}
          />
        </pixiContainer>
      )}
    </pixiContainer>
  );
}
