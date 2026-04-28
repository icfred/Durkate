import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { playSfx } from '../audio/sfx';

interface EarningsEvent {
  readonly id: number;
  readonly coins: number;
  readonly xp: number;
}

interface EarningsContextValue {
  readonly push: (coins: number, xp: number) => void;
}

const EarningsContext = createContext<EarningsContextValue | null>(null);

const TOAST_DURATION_MS = 2400;

export function EarningsProvider({ children }: { readonly children: ReactNode }) {
  const [event, setEvent] = useState<EarningsEvent | null>(null);
  const idRef = useRef(0);

  const push = useCallback((coins: number, xp: number) => {
    if (coins === 0 && xp === 0) return;
    idRef.current += 1;
    setEvent({ id: idRef.current, coins, xp });
    if (coins > 0) playSfx('coin-chime');
  }, []);

  useEffect(() => {
    if (!event) return;
    const t = setTimeout(() => {
      setEvent((current) => (current?.id === event.id ? null : current));
    }, TOAST_DURATION_MS);
    return () => {
      clearTimeout(t);
    };
  }, [event]);

  const value = useMemo<EarningsContextValue>(() => ({ push }), [push]);

  return (
    <EarningsContext.Provider value={value}>
      {children}
      {event && <EarningsToast key={event.id} coins={event.coins} xp={event.xp} />}
    </EarningsContext.Provider>
  );
}

export const useEarnings = (): EarningsContextValue => {
  const ctx = useContext(EarningsContext);
  if (!ctx) throw new Error('useEarnings must be used inside <EarningsProvider>');
  return ctx;
};

interface ToastProps {
  readonly coins: number;
  readonly xp: number;
}

function EarningsToast({ coins, xp }: ToastProps) {
  return (
    <>
      <style>{toastKeyframes}</style>
      <div style={overlay}>
        <div style={stamp}>
          <div style={label}>Stipend Received</div>
          <div style={amounts}>
            {coins > 0 && <span style={coinsStyle}>+{coins.toLocaleString()} ₽</span>}
            {coins > 0 && xp > 0 && <span style={sep}>·</span>}
            {xp > 0 && <span style={xpStyle}>+{xp.toLocaleString()} XP</span>}
          </div>
        </div>
      </div>
    </>
  );
}

const toastKeyframes = `
@keyframes earnings-slam {
  0%   { transform: scale(2.4) rotate(-10deg); opacity: 0; }
  18%  { transform: scale(0.96) rotate(-3deg); opacity: 1; }
  30%  { transform: scale(1) rotate(-3deg); opacity: 1; }
  82%  { transform: scale(1) rotate(-3deg); opacity: 1; }
  100% { transform: scale(1.04) rotate(-3deg); opacity: 0; }
}
`;

const overlay: CSSProperties = {
  position: 'fixed',
  top: '12%',
  left: 0,
  right: 0,
  display: 'flex',
  justifyContent: 'center',
  pointerEvents: 'none',
  zIndex: 9999,
};

const stamp: CSSProperties = {
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  padding: '14px 28px 16px',
  border: 'var(--bw-stamp) solid var(--stamp-red)',
  boxShadow: 'var(--sh-paper-lg)',
  textAlign: 'center',
  animation: `earnings-slam ${(TOAST_DURATION_MS / 1000).toString()}s var(--ease-stamp) forwards`,
  willChange: 'transform, opacity',
};

const label: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--stamp-red-ink)',
  marginBottom: 6,
};

const amounts: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'baseline',
  gap: 8,
};

const coinsStyle: CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  fontSize: 26,
  color: 'var(--ochre-dark)',
};

const xpStyle: CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  fontSize: 22,
  color: 'var(--approve-green-dark)',
};

const sep: CSSProperties = {
  fontFamily: 'var(--font-display)',
  color: 'var(--ink-60)',
  fontSize: 22,
};
