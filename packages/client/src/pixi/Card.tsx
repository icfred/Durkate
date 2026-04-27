import { useCallback, useMemo } from 'react';
import { Texture, type Graphics } from 'pixi.js';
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

const RANK_FONT = 20;
const SUIT_FONT_SMALL = 13;
const SUIT_FONT_BIG = 40;
const CORNER_PAD_X = 6;
const CORNER_PAD_Y = 4;
const RANK_SUIT_GAP = 19;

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
  /** When face-down and provided, renders this `cb_*` sprite instead of the
   *  fallback programmatic back. Pass the catalogue id (e.g. 'cb_geometric'). */
  readonly backSpriteId?: string;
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
  backSpriteId,
  onClick,
  onPointerEnter,
  onPointerLeave,
}: CardProps) {
  const backTexture = useMemo(
    () => (!card && backSpriteId ? Texture.from(`/sprites/${backSpriteId}.png`) : null),
    [card, backSpriteId],
  );
  const lift = selected ? 20 : hover ? 10 : 0;
  const outline = outlineOverride ?? theme.color.cardOutlineDefault;
  const outlineWidth = outlineOverride ? 2 : selected ? 2 : 1.5;
  const alpha = legal ? alphaScale : theme.card.illegalAlpha;

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();

      // Hard ink drop shadow.
      g.roundRect(SHADOW_OFFSET, SHADOW_OFFSET, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS).fill({
        color: 0x000000,
        alpha: 0.6,
      });

      // Trump ochre glow (drawn first so it sits behind the ink border).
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
        const faceColor = beaten ? 0xcfc3a3 : theme.color.cardFace;
        g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
          .fill(faceColor)
          .stroke({ color: outline, width: outlineWidth });
      } else if (backTexture) {
        // Sprite renders on top of the graphics; just lay the ink border so
        // every card edge reads consistently.
        g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS).stroke({
          color: outline,
          width: outlineWidth,
        });
      } else {
        // Fallback programmatic back: stamp-red base with paper frame inset.
        g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
          .fill(theme.color.cardBack)
          .stroke({ color: outline, width: outlineWidth });
        g.roundRect(6, 6, CARD_WIDTH - 12, CARD_HEIGHT - 12, 1).stroke({
          color: theme.color.cardBackPattern,
          width: 1.5,
        });
      }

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
    [card, outline, outlineWidth, trump, beaten, backTexture],
  );

  const interactive = Boolean(onClick ?? onPointerEnter ?? onPointerLeave);
  const suitColor = card ? SUIT_COLOR[card.suit] : theme.color.cardBackPattern;
  const rankStyle = {
    fontSize: RANK_FONT,
    fill: suitColor,
    fontFamily: FONT_DISPLAY,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  };
  const suitSmallStyle = {
    fontSize: SUIT_FONT_SMALL,
    fill: suitColor,
    fontFamily: FONT_SUIT,
  };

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
      {!card && backTexture && (
        <pixiSprite
          texture={backTexture}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          x={0}
          y={0}
        />
      )}
      {card ? (
        <>
          {/* Top-left corner: rank above, suit below. */}
          <pixiText
            text={card.rank}
            x={CORNER_PAD_X}
            y={CORNER_PAD_Y}
            style={rankStyle}
          />
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={CORNER_PAD_X}
            y={CORNER_PAD_Y + RANK_SUIT_GAP}
            style={suitSmallStyle}
          />
          {/* Center pip. */}
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={CARD_WIDTH / 2}
            y={CARD_HEIGHT / 2 + 2}
            anchor={0.5}
            style={{ fontSize: SUIT_FONT_BIG, fill: suitColor, fontFamily: FONT_SUIT }}
          />
          {/* Bottom-right corner: rank+suit, rotated 180° around the corner anchor. */}
          <pixiText
            text={card.rank}
            x={CARD_WIDTH - CORNER_PAD_X}
            y={CARD_HEIGHT - CORNER_PAD_Y}
            rotation={Math.PI}
            anchor={{ x: 0, y: 0 }}
            style={rankStyle}
          />
          <pixiText
            text={SUIT_GLYPH[card.suit]}
            x={CARD_WIDTH - CORNER_PAD_X}
            y={CARD_HEIGHT - CORNER_PAD_Y - RANK_SUIT_GAP}
            rotation={Math.PI}
            anchor={{ x: 0, y: 0 }}
            style={suitSmallStyle}
          />
        </>
      ) : !backTexture ? (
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
      ) : null}
    </pixiContainer>
  );
}
