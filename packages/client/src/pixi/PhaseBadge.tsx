import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';
import { theme } from '../theme';
import { FONT_DISPLAY } from './fonts';

interface PhaseBadgeProps {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly accent?: 'you' | 'opponent' | 'neutral';
}

const ACCENT_COLOR: Record<NonNullable<PhaseBadgeProps['accent']>, number> = {
  you: theme.color.accentYou,
  opponent: theme.color.accentOpponent,
  neutral: theme.color.accentNeutral,
};

const BADGE_WIDTH = 220;
const BADGE_HEIGHT = 38;

export function PhaseBadge({ text, x, y, accent = 'neutral' }: PhaseBadgeProps) {
  const accentColor = ACCENT_COLOR[accent];

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();
      // Hard ink shadow.
      g.rect(-BADGE_WIDTH / 2 + 2, 2, BADGE_WIDTH, BADGE_HEIGHT).fill({
        color: 0x000000,
        alpha: 0.55,
      });
      // Paper face.
      g.rect(-BADGE_WIDTH / 2, 0, BADGE_WIDTH, BADGE_HEIGHT)
        .fill(theme.color.cardFace)
        .stroke({ color: theme.color.cardOutlineDefault, width: 1.5 });
      // Accent stripe.
      g.rect(-BADGE_WIDTH / 2, BADGE_HEIGHT - 4, BADGE_WIDTH, 4).fill(accentColor);
    },
    [accentColor],
  );

  return (
    <pixiContainer x={x} y={y}>
      <pixiGraphics draw={draw} />
      <pixiText
        text={text}
        x={0}
        y={BADGE_HEIGHT / 2 - 2}
        anchor={0.5}
        style={{
          fontSize: 14,
          fill: theme.color.cardOutlineDefault,
          fontFamily: FONT_DISPLAY,
          fontWeight: '700',
          letterSpacing: 4,
        }}
      />
    </pixiContainer>
  );
}
