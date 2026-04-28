import type { CSSProperties } from 'react';
import { ALL_DIFFICULTIES } from '@durak/shared';
import { useDifficulty } from '../game/useDifficulty';
import { Button, Panel } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

interface OfflineMenuProps {
  readonly onPractice: () => void;
  readonly onBack: () => void;
}

export function OfflineMenu({ onPractice, onBack }: OfflineMenuProps) {
  const [difficulty, setDifficulty] = useDifficulty();

  useKeyboardNav({ onBack });

  return (
    <div style={pageStyle}>
      <header style={topBarStyle}>
        <Button kind="ghost" onClick={onBack}>
          ← back
        </Button>
        <span style={titleStyle}>OFFLINE</span>
        <span style={topBarSpacer} />
      </header>

      <main style={mainStyle}>
        <Panel title="Bot Difficulty" style={sectionStyle}>
          <div style={difficultyRowStyle}>
            {ALL_DIFFICULTIES.map((d) => {
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  autoFocus={active}
                  onClick={() => {
                    setDifficulty(d);
                  }}
                  style={{
                    ...difficultyBtnStyle,
                    background: active ? 'var(--bureau-60)' : 'var(--bureau-90)',
                    color: active ? 'var(--fg1)' : 'var(--fg3)',
                    borderColor: active ? 'var(--bureau-50)' : 'var(--bureau-70)',
                  }}
                >
                  {d}
                </button>
              );
            })}
          </div>
          <div style={primaryActionStyle}>
            <Button kind="primary" onClick={onPractice} fullWidth>
              practice · {difficulty} bot
            </Button>
          </div>
        </Panel>
      </main>
    </div>
  );
}

const pageStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'var(--bg)',
  color: 'var(--fg1)',
  display: 'flex',
  flexDirection: 'column',
  fontFamily: 'var(--font-typewriter)',
  overflow: 'auto',
};

const topBarStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '10px 18px',
  background: 'var(--bureau-100)',
  borderBottom: '1px solid var(--bureau-60)',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--fg2)',
  textTransform: 'uppercase',
};

const titleStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 18,
  letterSpacing: 'var(--ls-stamp)',
  color: 'var(--paper-90)',
};

const topBarSpacer: CSSProperties = { flex: 1 };

const mainStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: '40px 24px 24px',
  gap: 16,
};

const sectionStyle: CSSProperties = {
  width: '100%',
  maxWidth: 480,
};

const difficultyRowStyle: CSSProperties = {
  display: 'flex',
  gap: 4,
  marginBottom: 12,
};

const difficultyBtnStyle: CSSProperties = {
  flex: 1,
  padding: '10px 12px',
  border: '1px solid',
  borderRadius: 'var(--r-2)',
  cursor: 'pointer',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 'var(--ls-mono)',
  transition: 'background var(--d-fast), color var(--d-fast)',
};

const primaryActionStyle: CSSProperties = {
  display: 'flex',
  marginTop: 4,
};
