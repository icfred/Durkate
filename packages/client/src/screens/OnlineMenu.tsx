import { useEffect, useState, type CSSProperties } from 'react';
import { Button, Input, Panel } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REFRESH_INTERVAL_MS = 3000;

const WORKER_BASE_URL = (import.meta.env.VITE_WORKER_BASE_URL ?? 'ws://localhost:8787').replace(
  /\/$/,
  '',
);
const HTTP_BASE_URL = WORKER_BASE_URL.replace(/^ws/, 'http');

interface Lobby {
  readonly matchId: string;
  readonly openedAt: number;
}

const generateCode = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let code = '';
  for (let i = 0; i < 6; i++) {
    const byte = bytes[i] ?? 0;
    code += CODE_CHARS[byte % CODE_CHARS.length];
  }
  return code;
};

interface OnlineMenuProps {
  readonly onHost: (code: string) => void;
  readonly onJoin: (code: string) => void;
  readonly onBack: () => void;
}

export function OnlineMenu({ onHost, onJoin, onBack }: OnlineMenuProps) {
  const [joinCode, setJoinCode] = useState('');
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchLobbies = async () => {
      try {
        const res = await fetch(`${HTTP_BASE_URL}/lobbies`);
        if (!res.ok) throw new Error(`HTTP ${res.status.toString()}`);
        const data = (await res.json()) as { lobbies?: Lobby[] };
        if (cancelled) return;
        setLobbies(data.lobbies ?? []);
        setLobbyError(null);
      } catch (e) {
        if (cancelled) return;
        setLobbyError(e instanceof Error ? e.message : 'fetch failed');
      }
    };
    void fetchLobbies();
    const id = window.setInterval(() => {
      void fetchLobbies();
    }, REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const trimmedCode = joinCode.trim().toUpperCase();
  const canJoin = trimmedCode.length >= 4;

  useKeyboardNav({ onBack });

  return (
    <div style={pageStyle}>
      <header style={topBarStyle}>
        <Button kind="ghost" onClick={onBack}>
          ← back
        </Button>
        <span style={brandTitleStyle}>ONLINE</span>
        <span style={topBarSpacer} />
      </header>

      <main style={mainStyle}>
        <Panel title="Networked Match" style={sectionStyle}>
          <div style={primaryActionStyle}>
            <Button
              kind="warning"
              onClick={() => {
                onHost(generateCode());
              }}
              fullWidth
              autoFocus
            >
              host a match
            </Button>
          </div>

          <div style={joinRowStyle}>
            <div style={{ flex: 1 }}>
              <Input
                variant="bureau"
                size="code"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value.toUpperCase());
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canJoin) onJoin(trimmedCode);
                }}
                placeholder="MATCH CODE"
                maxLength={6}
              />
            </div>
            <Button
              kind="secondary"
              onClick={() => {
                if (canJoin) onJoin(trimmedCode);
              }}
              disabled={!canJoin}
            >
              join
            </Button>
          </div>
        </Panel>

        <Panel title="Open Lobbies" style={sectionStyle}>
          <div style={lobbiesHeaderStyle}>
            <span>{lobbyError ? 'server unreachable' : `${lobbies.length.toString()} open`}</span>
          </div>
          {lobbies.length === 0 ? (
            <div style={emptyStyle}>
              {lobbyError ? '— no connection —' : '— host one to get started —'}
            </div>
          ) : (
            <ul style={lobbyListStyle}>
              {lobbies.map((l) => (
                <li key={l.matchId}>
                  <button
                    type="button"
                    onClick={() => {
                      onJoin(l.matchId);
                    }}
                    style={lobbyRowStyle}
                  >
                    <span style={lobbyCodeStyle}>{l.matchId}</span>
                    <span style={lobbyAgeStyle}>{ageLabel(Date.now() - l.openedAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </main>
    </div>
  );
}

const ageLabel = (ms: number): string => {
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 60) return `${sec.toString()}s ago`;
  const min = Math.floor(sec / 60);
  return `${min.toString()}m ago`;
};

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
  padding: '32px 24px 24px',
  gap: 16,
};

const sectionStyle: CSSProperties = {
  width: '100%',
  maxWidth: 480,
};

const primaryActionStyle: CSSProperties = {
  display: 'flex',
  marginTop: 4,
};

const joinRowStyle: CSSProperties = {
  display: 'flex',
  gap: 8,
  alignItems: 'stretch',
  marginTop: 12,
};

const lobbiesHeaderStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  color: 'var(--fg3)',
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  marginBottom: 8,
};

const emptyStyle: CSSProperties = {
  color: 'var(--fg3)',
  fontFamily: 'var(--font-typewriter)',
  fontSize: 13,
  padding: '8px 0',
  textAlign: 'center',
};

const lobbyListStyle: CSSProperties = {
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
};

const lobbyRowStyle: CSSProperties = {
  width: '100%',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: 'var(--bureau-90)',
  color: 'var(--fg1)',
  border: '1px solid var(--bureau-60)',
  borderRadius: 'var(--r-2)',
  padding: '10px 14px',
  cursor: 'pointer',
  textAlign: 'left',
  fontFamily: 'var(--font-typewriter)',
  transition: 'background var(--d-fast), border-color var(--d-fast)',
};

const lobbyCodeStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 16,
  letterSpacing: '0.4em',
  color: 'var(--ochre-light)',
  textTransform: 'uppercase',
};

const lobbyAgeStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  color: 'var(--fg3)',
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
};
