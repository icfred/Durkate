import { useEffect, useState, type CSSProperties } from 'react';
import { signOut } from 'firebase/auth';
import { ALL_DIFFICULTIES } from '@durak/shared';
import { useUserProfile } from '../auth/useUserProfile';
import { useDifficulty } from '../game/useDifficulty';
import { getFirebaseAuth } from '../auth/firebase';
import { RankBadge } from '../ui/RankBadge';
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

interface MenuScreenProps {
  readonly onPractice: () => void;
  readonly onHost: (code: string) => void;
  readonly onJoin: (code: string) => void;
  readonly onCatalogue: () => void;
  readonly onLootbox: () => void;
}

export function MenuScreen({
  onPractice,
  onHost,
  onJoin,
  onCatalogue,
  onLootbox,
}: MenuScreenProps) {
  const { profile, updateDisplayName } = useUserProfile();
  const [difficulty, setDifficulty] = useDifficulty();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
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

  useKeyboardNav();

  return (
    <div style={pageStyle}>
      <header style={topBarStyle}>
        <span style={brandStyle}>DURAK</span>
        <span style={topBarSpacer} />
        {profile && <RankBadge coins={profile.coins} xp={profile.xp} size="small" />}
        <span style={handleStyle}>
          {editingName ? (
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => {
                setNameDraft(e.target.value);
              }}
              onBlur={() => {
                void updateDisplayName(nameDraft);
                setEditingName(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void updateDisplayName(nameDraft);
                  setEditingName(false);
                } else if (e.key === 'Escape') {
                  setEditingName(false);
                }
              }}
              autoFocus
              maxLength={20}
              style={nameInputStyle}
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setNameDraft(profile?.displayName ?? '');
                setEditingName(true);
              }}
              style={nameButtonStyle}
              title="click to edit display name"
            >
              {profile?.displayName ?? '…'}
              {profile?.isGuest && <span style={guestTagStyle}> · guest</span>}
            </button>
          )}
        </span>
        <button
          type="button"
          onClick={() => {
            void signOut(getFirebaseAuth());
          }}
          style={signLinkStyle}
        >
          sign out
        </button>
      </header>

      <main style={mainStyle}>
        <Panel title="Practice" style={sectionStyle}>
          <div style={difficultyRowStyle}>
            {ALL_DIFFICULTIES.map((d) => {
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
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
            <Button kind="primary" onClick={onPractice} fullWidth autoFocus>
              practice · {difficulty} bot
            </Button>
          </div>
        </Panel>

        <Panel title="Networked Match" style={sectionStyle}>
          <div style={primaryActionStyle}>
            <Button
              kind="warning"
              onClick={() => {
                onHost(generateCode());
              }}
              fullWidth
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

        <Panel title="Wardrobe" style={sectionStyle}>
          <div style={primaryActionStyle}>
            <Button kind="secondary" onClick={onCatalogue} fullWidth>
              browse cosmetics
            </Button>
          </div>
          <div style={primaryActionStyle}>
            <Button kind="warning" onClick={onLootbox} fullWidth>
              open lootbox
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

const brandStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 18,
  letterSpacing: 'var(--ls-stamp)',
  color: 'var(--stamp-red)',
};

const topBarSpacer: CSSProperties = { flex: 1 };

const handleStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  color: 'var(--fg1)',
  letterSpacing: '0.06em',
  textTransform: 'none',
};

const mainStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-start',
  padding: '32px 24px 48px',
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

const difficultyRowStyle: CSSProperties = {
  display: 'flex',
  gap: 4,
  marginBottom: 12,
};

const difficultyBtnStyle: CSSProperties = {
  flex: 1,
  padding: '8px 10px',
  border: '1px solid',
  borderRadius: 'var(--r-2)',
  cursor: 'pointer',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 'var(--ls-mono)',
  transition: 'background var(--d-fast), color var(--d-fast)',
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

const signLinkStyle: CSSProperties = {
  background: 'transparent',
  color: 'var(--fg3)',
  border: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  textDecoration: 'underline',
  padding: 0,
};

const nameButtonStyle: CSSProperties = {
  background: 'transparent',
  color: 'var(--fg1)',
  border: '1px dashed transparent',
  cursor: 'pointer',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  padding: '2px 6px',
};

const guestTagStyle: CSSProperties = {
  color: 'var(--fg3)',
  fontStyle: 'italic',
};

const nameInputStyle: CSSProperties = {
  background: 'var(--bureau-90)',
  color: 'var(--fg1)',
  border: '1px solid var(--bureau-50)',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  padding: '2px 6px',
  width: 160,
};
