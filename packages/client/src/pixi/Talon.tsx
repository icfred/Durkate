import { useCallback, useRef } from 'react';
import type { Container, Graphics } from 'pixi.js';
import { CARD_HEIGHT, CARD_WIDTH, Card } from './Card';
import type { Card as CardData } from '@durak/shared';
import { theme } from '../theme';
import { useGsapPulse } from '../hooks/useGsap';
import { FONT_MONO, FONT_PIXEL } from './fonts';

interface TalonProps {
  readonly count: number;
  readonly trumpCard: CardData;
  readonly x: number;
  readonly y: number;
  /** One sprite id per visible stack layer; cycled if there are more layers
   *  than ids. Lets the talon show a mix of both players' card backs since
   *  the deck visually represents cards everyone will draw. */
  readonly backSpriteIds?: readonly string[];
  /** cf_* sprite for the trump card's face texture (viewer-perspective). */
  readonly frontSpriteId?: string;
}

const STACK_OFFSET = 2;
const STACK_DEPTH = 4;
// Negative = trump tucked behind right edge of deck.
const TRUMP_OVERLAP = 14;

export function Talon({ count, trumpCard, x, y, backSpriteIds, frontSpriteId }: TalonProps) {
  const trumpRef = useRef<Container>(null);
  useGsapPulse(trumpRef, {
    minAlpha: 0.85,
    maxAlpha: 1,
    duration: theme.duration.pulseLoop * 1.6,
  });

  const stackBacks = Math.max(0, count - 1);
  const stackHeight = Math.min(STACK_DEPTH, stackBacks);

  const drawLabel = useCallback((g: Graphics) => {
    g.clear();
    g.rect(0, 0, CARD_WIDTH + 12, 22).fill({ color: 0x131410, alpha: 0.85 });
    g.rect(0, 20, CARD_WIDTH + 12, 2).fill(theme.color.trumpHighlight);
  }, []);

  // Trump rendered first (rotated 90° → visual size CARD_HEIGHT × CARD_WIDTH).
  // Stack rendered after so it overlaps the trump's left edge.
  return (
    <pixiContainer x={x} y={y}>
      {count > 0 && (
        <pixiContainer
          ref={trumpRef}
          x={CARD_WIDTH + CARD_HEIGHT / 2 - TRUMP_OVERLAP}
          y={CARD_HEIGHT / 2}
          angle={90}
          pivot={{ x: CARD_WIDTH / 2, y: CARD_HEIGHT / 2 }}
        >
          <Card card={trumpCard} x={0} y={0} trump {...(frontSpriteId && { frontSpriteId })} />
        </pixiContainer>
      )}
      {Array.from({ length: stackHeight }).map((_, i) => {
        const layerBack =
          backSpriteIds && backSpriteIds.length > 0
            ? backSpriteIds[i % backSpriteIds.length]
            : undefined;
        return (
          <Card
            key={i}
            card={undefined}
            x={i * STACK_OFFSET}
            y={i * STACK_OFFSET}
            {...(layerBack && { backSpriteId: layerBack })}
          />
        );
      })}
      {count > 0 && (
        <pixiContainer x={-6} y={CARD_HEIGHT + 16}>
          <pixiGraphics draw={drawLabel} />
          <pixiText
            text="TALON"
            x={8}
            y={11}
            anchor={{ x: 0, y: 0.5 }}
            style={{
              fontSize: 9,
              fill: theme.color.textDim,
              fontFamily: FONT_MONO,
              fontWeight: '700',
              letterSpacing: 1.5,
            }}
          />
          <pixiText
            text={count.toString()}
            x={CARD_WIDTH + 4}
            y={11}
            anchor={{ x: 1, y: 0.5 }}
            style={{
              fontSize: 14,
              fill: theme.color.text,
              fontFamily: FONT_PIXEL,
              letterSpacing: 0,
            }}
          />
        </pixiContainer>
      )}
    </pixiContainer>
  );
}
