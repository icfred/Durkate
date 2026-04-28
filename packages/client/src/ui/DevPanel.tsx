import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { DevControls } from '../game/useLocalGame';
import { useEarnings } from './EarningsToast';
import { postDevGrant } from '../economy/api';

interface GameRegistration {
  readonly dev: DevControls;
  readonly onReset: () => void;
}

interface DevContextValue {
  readonly registerGame: (reg: GameRegistration) => () => void;
}

const DevContext = createContext<DevContextValue | null>(null);

/**
 * Wraps the app so any screen can register its game dev controls (with
 * `useDevGameRegistration`) and the panel renders them. The panel itself
 * is opened with Ctrl+Shift+D.
 */
export function DevPanelProvider({ children }: { readonly children: ReactNode }) {
  const [registered, setRegistered] = useState<GameRegistration | null>(null);

  const registerGame = useCallback((reg: GameRegistration) => {
    setRegistered(reg);
    return () => {
      setRegistered((current) => (current === reg ? null : current));
    };
  }, []);

  const value = useMemo<DevContextValue>(() => ({ registerGame }), [registerGame]);

  return (
    <DevContext.Provider value={value}>
      {children}
      <DevPanel registered={registered} />
    </DevContext.Provider>
  );
}

/**
 * Screens with a local game (practice today; could be more later) call this
 * to make their dev controls available in the panel for as long as they're
 * mounted.
 */
export function useDevGameRegistration(reg: GameRegistration | null): void {
  const ctx = useContext(DevContext);
  useEffect(() => {
    if (!ctx || !reg) return;
    return ctx.registerGame(reg);
  }, [ctx, reg]);
}

interface DevPanelProps {
  readonly registered: GameRegistration | null;
}

function DevPanel({ registered }: DevPanelProps) {
  const [open, setOpen] = useState(false);
  const earnings = useEarnings();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, []);

  if (!open) return null;

  return (
    <div style={panelStyle}>
      <div style={titleStyle}>
        <span>DEV TOOLS</span>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
          }}
          style={closeStyle}
          aria-label="close dev panel"
        >
          ×
        </button>
      </div>
      <div style={hintStyle}>ctrl+shift+d to toggle</div>

      {registered ? (
        <>
          <Section title="Game">
            <Toggle
              label="auto-play (bot vs bot)"
              on={registered.dev.autoPlay}
              onChange={(v) => {
                registered.dev.setAutoPlay(v);
              }}
            />
            <Btn
              label="force win (you survive)"
              onClick={() => {
                registered.dev.forceEnd(true);
              }}
            />
            <Btn
              label="force lose (you durak)"
              onClick={() => {
                registered.dev.forceEnd(false);
              }}
            />
            <Btn label="reset / new seed" onClick={registered.onReset} />
          </Section>

          <Section title="Stamps">
            <Btn
              label="trigger БИТА"
              onClick={() => {
                registered.dev.triggerRoundEvent('bita');
              }}
            />
            <Btn
              label="trigger ВЗЯЛ"
              onClick={() => {
                registered.dev.triggerRoundEvent('take');
              }}
            />
          </Section>
        </>
      ) : (
        <div style={emptyStyle}>open a practice match to see game controls</div>
      )}

      <Section title="Economy (real grants)">
        <Btn
          label="grant +1000 ₽"
          onClick={() => {
            postDevGrant(1000, 0)
              .then((r) => {
                earnings.push(1000, 0);
                console.log('dev-grant ok', r);
              })
              .catch((e: unknown) => {
                console.warn('dev-grant failed', e);
              });
          }}
        />
        <Btn
          label="grant +10000 ₽"
          onClick={() => {
            postDevGrant(10_000, 0)
              .then((r) => {
                earnings.push(10_000, 0);
                console.log('dev-grant ok', r);
              })
              .catch((e: unknown) => {
                console.warn('dev-grant failed', e);
              });
          }}
        />
        <Btn
          label="grant +500 XP"
          onClick={() => {
            postDevGrant(0, 500)
              .then((r) => {
                earnings.push(0, 500);
                console.log('dev-grant ok', r);
              })
              .catch((e: unknown) => {
                console.warn('dev-grant failed', e);
              });
          }}
        />
      </Section>

      <Section title="Toasts (visual only)">
        <Btn
          label="+5 ₽ · +20 XP toast"
          onClick={() => {
            earnings.push(5, 20);
          }}
        />
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <div style={sectionStyle}>
      <div style={sectionTitleStyle}>{title}</div>
      <div style={rowStyle}>{children}</div>
    </div>
  );
}

function Btn({ label, onClick }: { readonly label: string; readonly onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={btnStyle}>
      {label}
    </button>
  );
}

function Toggle({
  label,
  on,
  onChange,
}: {
  readonly label: string;
  readonly on: boolean;
  readonly onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        onChange(!on);
      }}
      style={{
        ...btnStyle,
        background: on ? 'var(--ochre-dark)' : 'var(--bureau-90)',
        color: on ? 'var(--ink-100)' : 'var(--fg2)',
        borderColor: on ? 'var(--ochre)' : 'var(--bureau-50)',
      }}
    >
      {on ? '● ' : '○ '}
      {label}
    </button>
  );
}

const panelStyle: CSSProperties = {
  position: 'fixed',
  top: 12,
  left: 12,
  zIndex: 10000,
  background: 'var(--bureau-100)',
  border: '1px solid var(--ochre-dark)',
  boxShadow: 'var(--sh-paper-lg)',
  padding: '10px 14px 14px',
  minWidth: 240,
  maxWidth: 280,
  fontFamily: 'var(--font-mono)',
  color: 'var(--fg1)',
};

const titleStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontFamily: 'var(--font-display)',
  fontSize: 13,
  fontWeight: 700,
  letterSpacing: 'var(--ls-stamp)',
  color: 'var(--ochre)',
  textTransform: 'uppercase',
  borderBottom: '1px solid var(--bureau-60)',
  paddingBottom: 4,
};

const closeStyle: CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--fg3)',
  cursor: 'pointer',
  fontSize: 18,
  lineHeight: 1,
  padding: '0 4px',
};

const hintStyle: CSSProperties = {
  fontSize: 9,
  color: 'var(--fg3)',
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  marginTop: 2,
  marginBottom: 8,
};

const emptyStyle: CSSProperties = {
  fontSize: 10,
  color: 'var(--fg3)',
  fontStyle: 'italic',
  padding: '8px 0',
  borderTop: '1px solid var(--bureau-60)',
  borderBottom: '1px solid var(--bureau-60)',
  marginBottom: 8,
};

const sectionStyle: CSSProperties = {
  marginTop: 6,
};

const sectionTitleStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--fg3)',
  textTransform: 'uppercase',
  marginBottom: 4,
};

const rowStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
};

const btnStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  background: 'var(--bureau-90)',
  color: 'var(--fg1)',
  border: '1px solid var(--bureau-50)',
  padding: '5px 8px',
  cursor: 'pointer',
  textAlign: 'left',
  borderRadius: 'var(--r-2)',
};
