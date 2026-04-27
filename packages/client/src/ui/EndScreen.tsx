import { useEffect, type CSSProperties } from 'react';
import type { Outcome, PlayerId } from '@durak/shared';
import { Button, Stamp } from './ds';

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
  const headline = youAreDurak ? 'you are the durak' : 'case closed — you survived';
  const winners = outcome.winners ?? [];

  return (
    <div style={overlayStyle}>
      <style>{stampKeyframes}</style>
      <div style={panelStyle}>
        <div style={stampWrap}>
          <Stamp color={youAreDurak ? 'red' : 'green'} rotate={-6} size={64}>
            {youAreDurak ? 'ДУРАК' : 'BITA'}
          </Stamp>
        </div>
        <h2 style={headlineStyle}>{headline}</h2>
        {winners.length > 0 && (
          <p style={winnerLineStyle}>went out: {winners.join(' → ')}</p>
        )}
        <div style={actionRowStyle}>
          <Button kind="primary" onClick={onPlayAgain} hotkey="↵">
            play again
          </Button>
        </div>
      </div>
    </div>
  );
}

const overlayStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(12, 13, 10, 0.78)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 10,
  fontFamily: 'var(--font-typewriter)',
};

const panelStyle: CSSProperties = {
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  border: '1px solid var(--ink-100)',
  boxShadow: 'var(--sh-paper-xl)',
  padding: '40px 48px 28px',
  textAlign: 'center',
  minWidth: 360,
  position: 'relative',
};

const stampWrap: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  marginBottom: 8,
  animation: 'durak-stamp var(--d-stamp) var(--ease-stamp) both',
};

const headlineStyle: CSSProperties = {
  margin: '12px 0 0',
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 22,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
};

const winnerLineStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--ink-70)',
  marginTop: 12,
};

const actionRowStyle: CSSProperties = {
  marginTop: 20,
  display: 'flex',
  justifyContent: 'center',
};

const stampKeyframes = `
@keyframes durak-stamp {
  0%   { transform: scale(2.4); opacity: 0; }
  60%  { transform: scale(0.95); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
`;
