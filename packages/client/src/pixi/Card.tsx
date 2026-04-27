import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import type { Card as CardData, Suit } from '@durak/shared';
import { theme } from '../theme';

export const CARD_WIDTH = theme.card.width;
export const CARD_HEIGHT = theme.card.height;

const SUIT_GLYPH: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const SUIT_COLOR: Record<Suit, number> = {
  hearts: theme.color.suitRed,
  diamonds: theme.color.suitRed,
  clubs: theme.color.suitBlack,
  spades: theme.color.suitBlack,
};

interface CardProps {
  readonly card: CardData | undefined;
  readonly x: number;
  readonly y: number;
  readonly hover?: boolean;
  readonly selected?: boolean;
  readonly legal?: boolean;
  readonly alphaScale?: number;
  readonly outlineOverride?: number;
  readonly onClick?: () => void;
  readonly onPointerEnter?: () => void;
  readonly onPointerLeave?: () => void;
}

export function Card({
  card,
  x,
  y,
  hover = false,
  selected = false,
  legal = true,
  alphaScale = 1,
  outlineOverride,
  onClick,
  onPointerEnter,
  onPointerLeave,
}: CardProps) {
  const lift = selected ? 20 : hover ? 10 : 0;
  const baseOutline = selected
    ? theme.color.cardOutlineSelected
    : hover
      ? theme.color.cardOutlineHover
      : theme.color.cardOutlineDefault;
  const outline = outlineOverride ?? baseOutline;
  const outlineWidth = outlineOverride ? 3 : selected ? 3 : hover ? 2 : 1;
  const alpha = legal ? alphaScale : theme.card.illegalAlpha;

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();
      g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, theme.card.radius)
        .fill(card ? theme.color.cardFace : theme.color.cardBack)
        .stroke({ color: outline, width: outlineWidth });
      if (!card) {
        g.roundRect(8, 8, CARD_WIDTH - 16, CARD_HEIGHT - 16, 4).fill(theme.color.cardBackPattern);
      }
    },
    [card, outline, outlineWidth],
  );

  const interactive = Boolean(onClick ?? onPointerEnter ?? onPointerLeave);

  return (
    <pixiContainer
      x={x}
      y={y - lift}
      alpha={alpha}
      eventMode={interactive ? 'static' : 'passive'}
      cursor={interactive ? 'pointer' : 'default'}
      {...(onClick && { onClick })}
      {...(onPointerEnter && { onPointerEnter })}
      {...(onPointerLeave && { onPointerLeave })}
    >
      <pixiGraphics draw={draw} />
      {card && (
        <>
          <pixiText
            text={card.rank}
            x={8}
            y={4}
            style={{ fontSize: 18, fill: SUIT_COLOR[card.suit], fontWeight: 'bold' }}
          />
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={8}
            y={26}
            style={{ fontSize: 16, fill: SUIT_COLOR[card.suit] }}
          />
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={CARD_WIDTH / 2}
            y={CARD_HEIGHT / 2}
            anchor={0.5}
            style={{ fontSize: 36, fill: SUIT_COLOR[card.suit] }}
          />
        </>
      )}
    </pixiContainer>
  );
}
