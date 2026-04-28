import type { CSSProperties } from 'react';

/**
 * Decorative animated overlay for "unusual"-tier avatars (TF2 hat-effect
 * inspiration). Renders a handful of fx_sparkle.png particles at fixed
 * offsets around the figure with staggered fade-and-drift animations.
 *
 * Plug into PlayerBanner via `<AvatarSparkles />` as `avatarOverlay`.
 *
 * For now this is a single PoC effect. As we add more (bubbles, slam-burst
 * trails, etc.) we'll extend with an `effect={'sparkle'|'bubbles'|...}` prop
 * and a switch.
 */

const PARTICLES: Array<{ readonly top: string; readonly left: string; readonly delay: number; readonly size: number }> = [
  { top: '4%', left: '12%', delay: 0, size: 12 },
  { top: '18%', left: '78%', delay: 0.4, size: 10 },
  { top: '62%', left: '4%', delay: 0.8, size: 14 },
  { top: '74%', left: '82%', delay: 1.2, size: 11 },
  { top: '38%', left: '50%', delay: 1.6, size: 9 },
];

const KEYFRAMES = `
@keyframes avatar-sparkle-twinkle {
  0%   { opacity: 0; transform: scale(0.5) rotate(0deg) translateY(0); }
  20%  { opacity: 1; transform: scale(1) rotate(45deg) translateY(-2px); }
  60%  { opacity: 1; transform: scale(1.1) rotate(180deg) translateY(-4px); }
  100% { opacity: 0; transform: scale(0.5) rotate(360deg) translateY(-8px); }
}
`;

export function AvatarSparkles() {
  return (
    <>
      <style>{KEYFRAMES}</style>
      <div style={containerStyle}>
        {PARTICLES.map((p, i) => (
          <img
            key={i}
            src="/sprites/fx_sparkle.png"
            alt=""
            aria-hidden
            style={{
              ...particleStyle,
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: `${p.delay.toFixed(2)}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}

const containerStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
};

const particleStyle: CSSProperties = {
  position: 'absolute',
  imageRendering: 'pixelated',
  animationName: 'avatar-sparkle-twinkle',
  animationDuration: '2s',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
  opacity: 0,
};
