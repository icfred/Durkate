import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import type { Card as CardData, Suit } from '@durak/shared';
import { theme } from '../theme';
import { FONT_DISPLAY, FONT_SUIT } from './fonts';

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

const CARD_RADIUS = 2;
const SHADOW_OFFSET = 2;
const TRUMP_RING_GAP = 2;
const TRUMP_RING_WIDTH = 2;

interface CardProps {
  readonly card: CardData | undefined;
  readonly x: number;
  readonly y: number;
  readonly hover?: boolean;
  readonly selected?: boolean;
  readonly legal?: boolean;
  readonly alphaScale?: number;
  readonly outlineOverride?: number;
  readonly trump?: boolean;
  readonly beaten?: boolean;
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
  trump = false,
  beaten = false,
  onClick,
  onPointerEnter,
  onPointerLeave,
}: CardProps) {
  const lift = selected ? 20 : hover ? 10 : 0;
  const outline = outlineOverride ?? theme.color.cardOutlineDefault;
  const outlineWidth = outlineOverride ? 2 : selected ? 2 : 1.5;
  const alpha = legal ? alphaScale : theme.card.illegalAlpha;

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();

      // Paper drop shadow — hard offset, no blur.
      g.roundRect(SHADOW_OFFSET, SHADOW_OFFSET, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS).fill({
        color: 0x000000,
        alpha: 0.6,
      });

      // Trump ochre ring (drawn before card so it sits behind the border).
      if (trump) {
        g.roundRect(
          -TRUMP_RING_GAP,
          -TRUMP_RING_GAP,
          CARD_WIDTH + TRUMP_RING_GAP * 2,
          CARD_HEIGHT + TRUMP_RING_GAP * 2,
          CARD_RADIUS + 1,
        ).fill(theme.color.trumpHighlight);
      }

      if (card) {
        // Paper face — desaturated to paper-80 if beaten.
        const faceColor = beaten ? 0xcfc3a3 : theme.color.cardFace;
        g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
          .fill(faceColor)
          .stroke({ color: outline, width: outlineWidth });
      } else {
        // Card back — stamp-red base with paper frame inset.
        g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
          .fill(theme.color.cardBack)
          .stroke({ color: outline, width: outlineWidth });
        g.roundRect(6, 6, CARD_WIDTH - 12, CARD_HEIGHT - 12, 1).stroke({
          color: theme.color.cardBackPattern,
          width: 1.5,
        });
      }

      // Trump outer line (sharper second pass, defines the ring).
      if (trump) {
        g.roundRect(
          -TRUMP_RING_GAP - TRUMP_RING_WIDTH / 2,
          -TRUMP_RING_GAP - TRUMP_RING_WIDTH / 2,
          CARD_WIDTH + (TRUMP_RING_GAP + TRUMP_RING_WIDTH / 2) * 2,
          CARD_HEIGHT + (TRUMP_RING_GAP + TRUMP_RING_WIDTH / 2) * 2,
          CARD_RADIUS + 1,
        ).stroke({ color: theme.color.trumpHighlight, width: TRUMP_RING_WIDTH });
      }
    },
    [card, outline, outlineWidth, trump, beaten],
  );

  const interactive = Boolean(onClick ?? onPointerEnter ?? onPointerLeave);
  const suitColor = card ? SUIT_COLOR[card.suit] : theme.color.cardBackPattern;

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
      {card ? (
        <>
          <pixiText
            text={card.rank}
            x={6}
            y={4}
            style={{
              fontSize: 18,
              fill: suitColor,
              fontFamily: FONT_DISPLAY,
              fontWeight: '700',
              letterSpacing: 1,
            }}
          />
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={6}
            y={26}
            style={{
              fontSize: 12,
              fill: suitColor,
              fontFamily: FONT_SUIT,
            }}
          />
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={CARD_WIDTH / 2}
            y={CARD_HEIGHT / 2 + 2}
            anchor={0.5}
            style={{
              fontSize: 36,
              fill: suitColor,
              fontFamily: FONT_SUIT,
            }}
          />
          <pixiContainer
            x={CARD_WIDTH - 6}
            y={CARD_HEIGHT - 4}
            angle={180}
            pivot={{ x: 0, y: 0 }}
          >
            <pixiText
              text={card.rank}
              x={0}
              y={-18}
              style={{
                fontSize: 18,
                fill: suitColor,
                fontFamily: FONT_DISPLAY,
                fontWeight: '700',
                letterSpacing: 1,
              }}
            />
            <pixiText
              text={SUIT_GLYPH[card.suit]}
              x={0}
              y={-40}
              style={{
                fontSize: 12,
                fill: suitColor,
                fontFamily: FONT_SUIT,
              }}
            />
          </pixiContainer>
        </>
      ) : (
        <pixiText
          text="D"
          x={CARD_WIDTH / 2}
          y={CARD_HEIGHT / 2}
          anchor={0.5}
          style={{
            fontSize: 38,
            fill: 0xefe6d2,
            fontFamily: FONT_DISPLAY,
            fontWeight: '700',
            letterSpacing: 4,
          }}
        />
      )}
    </pixiContainer>
  );
}
