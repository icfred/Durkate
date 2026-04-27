import { useEffect, useState, type CSSProperties } from 'react';
import type { RoundEvent } from '../game/useLocalGame';

interface ActionStampProps {
  readonly event: RoundEvent | null;
}

interface StampDef {
  readonly text: string;
  readonly color: string;
}

const STAMPS: Record<RoundEvent['type'], StampDef> = {
  take: { text: 'ВЗЯЛ', color: 'var(--stamp-red)' },
  bita: { text: 'БИТА', color: 'var(--approve-green)' },
};

const VISIBLE_MS = 700;
const FADE_MS = 280;

/**
 * Slams a stamp on the screen when a round resolves. CSS-rendered (not the
 * `as_*.png` sprites — those have opaque backgrounds baked in). Sits above
 * the canvas, ignores pointer events.
 */
export function ActionStamp({ event }: ActionStampProps) {
  const [shown, setShown] = useState<RoundEvent | null>(null);
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    if (!event) return;
    setShown(event);
    setPhase('in');
    const fadeTimer = window.setTimeout(() => {
      setPhase('out');
    }, VISIBLE_MS);
    const clearTimer = window.setTimeout(() => {
      setShown(null);
    }, VISIBLE_MS + FADE_MS);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(clearTimer);
    };
  }, [event]);

  if (!shown) return null;
  const def = STAMPS[shown.type];

  return (
    <>
      <style>{keyframes}</style>
      <div style={overlayStyle} aria-hidden>
        <div
          key={shown.key}
          style={{
            ...stampStyle,
            color: def.color,
            borderColor: def.color,
            animation:
              phase === 'in'
                ? `action-slam ${(VISIBLE_MS / 1000).toString()}s var(--ease-stamp) forwards`
                : `action-fade ${(FADE_MS / 1000).toString()}s var(--ease-snap) forwards`,
          }}
        >
          {def.text}
        </div>
      </div>
    </>
  );
}

const keyframes = `
@keyframes action-slam {
  0%   { transform: scale(2.6) rotate(-12deg); opacity: 0; }
  18%  { transform: scale(0.94) rotate(-6deg); opacity: 1; }
  30%  { transform: scale(1) rotate(-6deg); opacity: 1; }
  100% { transform: scale(1) rotate(-6deg); opacity: 1; }
}
@keyframes action-fade {
  from { transform: scale(1) rotate(-6deg); opacity: 1; }
  to   { transform: scale(1.06) rotate(-6deg); opacity: 0; }
}
`;

const overlayStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'none',
  zIndex: 8,
};

const stampStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 96,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  border: 'var(--bw-stamp) solid',
  padding: '12px 32px',
  background: 'transparent',
  textShadow: '3px 3px 0 rgba(12, 13, 10, 0.55)',
  filter:
    'drop-shadow(2px 2px 0 rgba(12, 13, 10, 0.35)) drop-shadow(0 0 16px rgba(0,0,0,0.35))',
};
