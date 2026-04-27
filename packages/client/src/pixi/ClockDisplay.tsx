import { useEffect, useState } from 'react';
import type { PlayerId } from '@durak/shared';
import { theme } from '../theme';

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
  const label = isLocal ? `YOU · ${seconds}s` : `OPPONENT · ${seconds}s`;

  return (
    <pixiContainer x={x} y={y}>
      <pixiText
        text={label}
        anchor={0.5}
        style={{
          fontSize: 22,
          fill: color,
          fontWeight: 'bold',
          letterSpacing: 2,
        }}
      />
    </pixiContainer>
  );
}
