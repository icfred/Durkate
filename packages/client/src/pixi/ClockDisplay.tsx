import { useEffect, useState } from 'react';
import type { PlayerId } from '@durak/shared';
import { theme } from '../theme';
import { FONT_MONO, FONT_PIXEL } from './fonts';

export interface ClockSnapshot {
  readonly activePlayerId: PlayerId;
  readonly budgetMs: number;
  readonly bankMs: number;
  readonly turnStartedAt: number;
}

interface ClockDisplayProps {
  readonly clock: ClockSnapshot;
  readonly localPlayerId: PlayerId;
  readonly x: number;
  readonly y: number;
}

const TICK_MS = 100;
const LOW_TIME_MS = 5000;

export function ClockDisplay({ clock, localPlayerId, x, y }: ClockDisplayProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  const elapsed = Math.max(0, now - clock.turnStartedAt);
  const total = clock.budgetMs + clock.bankMs;
  const remaining = Math.max(0, total - elapsed);
  const seconds = (remaining / 1000).toFixed(1);

  const isLocal = clock.activePlayerId === localPlayerId;
  const baseColor = isLocal ? theme.color.accentYou : theme.color.accentOpponent;
  const color = remaining <= LOW_TIME_MS ? theme.color.targetFails : baseColor;
  const label = isLocal ? 'YOU' : 'OPPONENT';

  return (
    <pixiContainer x={x} y={y}>
      <pixiText
        text={label}
        anchor={{ x: 0.5, y: 1 }}
        x={0}
        y={-2}
        style={{
          fontSize: 10,
          fill: theme.color.textDim,
          fontFamily: FONT_MONO,
          fontWeight: '700',
          letterSpacing: 2,
        }}
      />
      <pixiText
        text={`${seconds}s`}
        anchor={0.5}
        x={0}
        y={14}
        style={{
          fontSize: 26,
          fill: color,
          fontFamily: FONT_PIXEL,
          letterSpacing: 0,
        }}
      />
    </pixiContainer>
  );
}
