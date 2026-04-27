import { useCallback, useState } from 'react';
import type { Graphics } from 'pixi.js';
import { theme } from '../theme';
import { useSfx } from '../audio/useSfx';

interface ButtonProps {
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width?: number;
  readonly height?: number;
  readonly enabled?: boolean;
  readonly onClick: () => void;
}

const DEFAULT_WIDTH = 110;
const DEFAULT_HEIGHT = 32;

export function Button({
  label,
  x,
  y,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  enabled = true,
  onClick,
}: ButtonProps) {
  const [hovered, setHovered] = useState(false);
  const sfx = useSfx();

  const draw = useCallback(
    (g: Graphics) => {
      g.clear();
      const fill = !enabled
        ? theme.color.panelDisabled
        : hovered
          ? theme.color.panelHover
          : theme.color.panel;
      g.roundRect(0, 0, width, height, 4)
        .fill(fill)
        .stroke({ color: theme.color.border, width: 1 });
    },
    [enabled, hovered, width, height],
  );

  return (
    <pixiContainer
      x={x}
      y={y}
      eventMode={enabled ? 'static' : 'passive'}
      cursor={enabled ? 'pointer' : 'default'}
      alpha={enabled ? 1 : 0.5}
      {...(enabled && {
        onClick: () => {
          sfx('ui-click');
          onClick();
        },
        onPointerEnter: () => {
          setHovered(true);
        },
        onPointerLeave: () => {
          setHovered(false);
        },
      })}
    >
      <pixiGraphics draw={draw} />
      <pixiText
        text={label}
        x={width / 2}
        y={height / 2}
        anchor={0.5}
        style={{ fontSize: 13, fill: theme.color.text }}
      />
    </pixiContainer>
  );
}
