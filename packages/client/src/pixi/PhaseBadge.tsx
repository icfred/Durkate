import { useCallback } from 'react';
import type { Graphics } from 'pixi.js';

interface PhaseBadgeProps {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly accent?: 'you' | 'opponent' | 'neutral';
}

const ACCENT_COLOR: Record<NonNullable<PhaseBadgeProps['accent']>, number> = {
  you: 0x4caf50,
  opponent: 0xc83232,
  neutral: 0x808090,
};

export function PhaseBadge({ text, x, y, accent = 'neutral' }: PhaseBadgeProps) {
  const accentColor = ACCENT_COLOR[accent];

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();
      g.roundRect(-100, 0, 200, 36, 4).fill({ color: 0x000000, alpha: 0.5 });
      g.rect(-100, 33, 200, 3).fill(accentColor);
    },
    [accentColor],
  );

  return (
    <pixiContainer x={x} y={y}>
      <pixiGraphics draw={draw} />
      <pixiText
        text={text}
        x={0}
        y={18}
        anchor={0.5}
        style={{
          fontSize: 16,
          fill: 0xeeeeee,
          fontWeight: 'bold',
          letterSpacing: 2,
        }}
      />
    </pixiContainer>
  );
}
