import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import type { Outcome, PlayerId } from '@durak/shared';

interface EndScreenProps {
  readonly outcome: Outcome;
  readonly localPlayerId: PlayerId;
  readonly onPlayAgain: () => void;
}

export function EndScreen({ outcome, localPlayerId, onPlayAgain }: EndScreenProps) {
  useEffect(() => {
    if (!outcome.ended) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onPlayAgain();
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, [outcome.ended, onPlayAgain]);

  if (!outcome.ended) return null;

  const youAreDurak = outcome.durak === localPlayerId;
  const headline = youAreDurak ? 'you are the durak' : 'you survived';
  const subline = youAreDurak ? 'better luck next round' : `durak: ${outcome.durak ?? '?'}`;
  const winners = outcome.winners ?? [];

  return (
    <div style={overlayStyle}>
      <style>{stampKeyframes}</style>
      <div style={panelStyle}>
        <div style={stampStyle}>ДУРАК</div>
        <h2 style={{ margin: '0.5rem 0 0', fontSize: 22 }}>{headline}</h2>
        <p style={{ color: '#aaa', fontSize: 14, marginTop: 6 }}>{subline}</p>
        {winners.length > 0 && (
          <p style={{ color: '#888', fontSize: 13, marginTop: 12 }}>
            went out, in order: {winners.join(' → ')}
          </p>
        )}
        <button type="button" onClick={onPlayAgain} style={playAgainStyle}>
          play again (enter)
        </button>
      </div>
    </div>
  );
}

const overlayStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(8, 8, 14, 0.78)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 10,
};

const panelStyle: CSSProperties = {
  background: '#16161e',
  border: '1px solid #303040',
  borderRadius: 8,
  padding: '2rem 2.5rem',
  textAlign: 'center',
  minWidth: 320,
  color: '#ddd',
};

const stampStyle: CSSProperties = {
  display: 'inline-block',
  fontFamily: 'Georgia, serif',
  fontSize: 56,
  fontWeight: 700,
  color: '#c83232',
  border: '4px solid #c83232',
  padding: '0.4rem 1.2rem',
  borderRadius: 6,
  letterSpacing: 4,
  transform: 'rotate(-6deg)',
  animation: 'durak-stamp 360ms cubic-bezier(0.2, 1.4, 0.4, 1) both',
};

const playAgainStyle: CSSProperties = {
  marginTop: 20,
  padding: '0.6rem 1.4rem',
  background: '#2a2a40',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 14,
};

const stampKeyframes = `
@keyframes durak-stamp {
  0%   { transform: rotate(-6deg) scale(2.4); opacity: 0; }
  60%  { transform: rotate(-6deg) scale(0.9); opacity: 1; }
  100% { transform: rotate(-6deg) scale(1); opacity: 1; }
}
`;
