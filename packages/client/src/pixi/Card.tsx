import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import type { Card as CardData, Suit } from '@durak/shared';

export const CARD_WIDTH = 80;
export const CARD_HEIGHT = 120;
const CARD_RADIUS = 8;

const SUIT_GLYPH: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const SUIT_COLOR: Record<Suit, number> = {
  hearts: 0xc83232,
  diamonds: 0xc83232,
  clubs: 0x202020,
  spades: 0x202020,
};

const FACE_BG = 0xfafaf2;
const BACK_BG = 0x2a2a3a;
const BACK_PATTERN = 0x404068;
const OUTLINE_DEFAULT = 0xc0c0c0;
const OUTLINE_HOVER = 0xa0a0a0;
const OUTLINE_SELECTED = 0x4a90e2;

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

const ILLEGAL_ALPHA = 0.4;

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
  const baseOutline = selected ? OUTLINE_SELECTED : hover ? OUTLINE_HOVER : OUTLINE_DEFAULT;
  const outline = outlineOverride ?? baseOutline;
  const outlineWidth = outlineOverride ? 3 : selected ? 3 : hover ? 2 : 1;
  const alpha = legal ? alphaScale : ILLEGAL_ALPHA;

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();
      g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
        .fill(card ? FACE_BG : BACK_BG)
        .stroke({ color: outline, width: outlineWidth });
      if (!card) {
        g.roundRect(8, 8, CARD_WIDTH - 16, CARD_HEIGHT - 16, 4).fill(BACK_PATTERN);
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
