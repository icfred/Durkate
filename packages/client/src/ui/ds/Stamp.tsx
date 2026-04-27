import type { CSSProperties, ReactNode } from 'react';

type Color = 'red' | 'green' | 'ochre';

interface StampProps {
  readonly children: ReactNode;
  readonly color?: Color;
  readonly rotate?: number;
  readonly size?: number;
  readonly style?: CSSProperties;
}

/**
 * Tilted stamp box — for ДУРАК screens, action overlays (ВЗЯЛ / ПАС / БИТА).
 * Heavy stamp border, glow halo, uppercase display caps.
 */
export function Stamp({ children, color = 'red', rotate = -5, size = 56, style }: StampProps) {
  const tone = COLOR_MAP[color];
  return (
    <div
      style={{
        ...base,
        fontSize: size,
        color: tone,
        borderColor: tone,
        transform: `rotate(${rotate.toString()}deg)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const COLOR_MAP: Record<Color, string> = {
  red: 'var(--stamp-red)',
  green: 'var(--approve-green)',
  ochre: 'var(--ochre-dark)',
};

const base: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  border: 'var(--bw-stamp) solid',
  padding: '8px 22px',
  display: 'inline-block',
  lineHeight: 1,
  boxShadow: 'var(--sh-glow-stamp)',
};
