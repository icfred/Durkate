import type { CSSProperties } from 'react';
import { ALL_DIFFICULTIES, type Difficulty } from '@durak/shared';
import { useDifficulty } from '../game/useDifficulty';
import { Button, MenuTile, type MenuTileTone } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

interface OfflineMenuProps {
  readonly onPractice: () => void;
  readonly onBack: () => void;
}

const META: Record<
  Difficulty,
  { tone: MenuTileTone; badge: string; title: string; subtitle: string }
> = {
  easy: {
    tone: 'paper',
    badge: 'I',
    title: 'Easy Bot',
    subtitle: 'casual — bot misses chains, no kozyr discipline',
  },
  medium: {
    tone: 'ochre',
    badge: 'II',
    title: 'Medium Bot',
    subtitle: 'standard — bot plays sound mid-game tactics',
  },
  hard: {
    tone: 'red',
    badge: 'III',
    title: 'Hard Bot',
    subtitle: 'punishing — bot tracks beats and saves trumps',
  },
};

export function OfflineMenu({ onPractice, onBack }: OfflineMenuProps) {
  const [difficulty, setDifficulty] = useDifficulty();

  useKeyboardNav({ onBack });

  const start = (d: Difficulty) => {
    setDifficulty(d);
    onPractice();
  };

  return (
    <div style={pageStyle} className="menu-screen">
      <header style={topBarStyle}>
        <Button kind="ghost" onClick={onBack}>
          ← back
        </Button>
        <span style={brandTitleStyle}>OFFLINE</span>
        <span style={topBarSpacer} />
      </header>

      <main style={mainStyle}>
        <div style={hubStyle}>
          <div style={sectionTitleStyle}>Pick a difficulty — match starts immediately</div>
          {ALL_DIFFICULTIES.map((d) => {
            const m = META[d];
            const isLast = difficulty === d;
            return (
              <MenuTile
                key={d}
                tone={m.tone}
                badge={m.badge}
                title={m.title}
                subtitle={m.subtitle}
                onClick={() => {
                  start(d);
                }}
                autoFocus={isLast}
                {...(isLast && { activeMark: 'Last played' })}
              />
            );
          })}
        </div>
        <div style={footerHintStyle}>↑↓ navigate · enter start match · esc back</div>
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

const brandTitleStyle: CSSProperties = {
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
  gap: 20,
};

const hubStyle: CSSProperties = {
  width: '100%',
  maxWidth: 720,
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
};

const sectionTitleStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
  paddingBottom: 4,
};

const footerHintStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
};
