import { useEffect, useState, type CSSProperties } from 'react';
import type { RoundEvent } from '../game/useLocalGame';

interface ActionStampProps {
  readonly event: RoundEvent | null;
}

const SPRITE_BY_TYPE: Record<RoundEvent['type'], string> = {
  take: '/sprites/as_take.png',
  bita: '/sprites/as_bita.png',
};

const VISIBLE_MS = 700;
const FADE_MS = 280;

/**
 * HTML overlay that slams a pre-rendered stamp sprite (`as_*.png`) onto the
 * screen when a round resolves. The sprite is the source of truth; we only
 * animate it here. Sits on top of the Pixi canvas, ignores pointer events.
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
  const src = SPRITE_BY_TYPE[shown.type];

  return (
    <>
      <style>{keyframes}</style>
      <div style={overlayStyle} aria-hidden>
        <img
          key={shown.key}
          src={src}
          alt=""
          className="sprite"
          style={{
            ...stampStyle,
            animation:
              phase === 'in'
                ? `action-slam ${(VISIBLE_MS / 1000).toString()}s var(--ease-stamp) forwards`
                : `action-fade ${(FADE_MS / 1000).toString()}s var(--ease-snap) forwards`,
          }}
        />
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
  width: 360,
  height: 'auto',
  filter: 'drop-shadow(4px 4px 0 rgba(12, 13, 10, 0.55))',
};
