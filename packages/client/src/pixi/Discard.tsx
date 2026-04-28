import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import { CARD_HEIGHT, CARD_WIDTH, Card } from './Card';
import { theme } from '../theme';
import { FONT_MONO, FONT_PIXEL } from './fonts';

interface DiscardProps {
  readonly count: number;
  readonly x: number;
  readonly y: number;
  /** One sprite id per visible stack layer; cycled if there are more layers
   *  than ids. Lets the bita pile show a mix of both players' card backs. */
  readonly backSpriteIds?: readonly string[];
}

const ROTATIONS = [-12, 4, -3];

export function Discard({ count, x, y, backSpriteIds }: DiscardProps) {
  const stackBacks = Math.min(3, count);

  const drawLabel = useCallback((g: Graphics) => {
    g.clear();
    g.rect(0, 0, CARD_WIDTH + 12, 22).fill({ color: 0x131410, alpha: 0.85 });
    g.rect(0, 20, CARD_WIDTH + 12, 2).fill(theme.color.accentNeutral);
  }, []);

  const drawEmptyOutline = useCallback((g: Graphics) => {
    g.clear();
    g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, 2).stroke({
      color: theme.color.border,
      width: 1,
      alpha: 0.5,
    });
  }, []);

  return (
    <pixiContainer x={x} y={y}>
      {count === 0 ? (
        <pixiGraphics draw={drawEmptyOutline} />
      ) : (
        Array.from({ length: stackBacks }).map((_, i) => {
          const layerBack =
            backSpriteIds && backSpriteIds.length > 0
              ? backSpriteIds[i % backSpriteIds.length]
              : undefined;
          return (
            <pixiContainer
              key={i}
              x={CARD_WIDTH / 2 + (i - 1) * 4}
              y={CARD_HEIGHT / 2 + (i - 1) * 2}
              angle={ROTATIONS[i] ?? 0}
              pivot={{ x: CARD_WIDTH / 2, y: CARD_HEIGHT / 2 }}
              alpha={0.85}
            >
              <Card card={undefined} x={0} y={0} {...(layerBack && { backSpriteId: layerBack })} />
            </pixiContainer>
          );
        })
      )}
      <pixiContainer x={-6} y={CARD_HEIGHT + 16}>
        <pixiGraphics draw={drawLabel} />
        <pixiText
          text="BITA"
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
    </pixiContainer>
  );
}
