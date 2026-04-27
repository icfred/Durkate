import { useEffect, useState, type CSSProperties } from 'react';
import { signOut } from 'firebase/auth';
import { ALL_DIFFICULTIES } from '@durak/shared';
import { useUserProfile } from '../auth/useUserProfile';
import { useDifficulty } from '../game/useDifficulty';
import { getFirebaseAuth } from '../auth/firebase';
import { RankBadge } from '../ui/RankBadge';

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
}

export function MenuScreen({ onPractice, onHost, onJoin }: MenuScreenProps) {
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

  return (
    <div style={pageStyle}>
      <div style={panelStyle}>
        <h1 style={titleStyle}>durak</h1>
        <p style={taglineStyle}>fast, snappy, online.</p>

        <div style={authRowStyle}>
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
              {profile?.isGuest && <span style={guestTagStyle}> (guest)</span>}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void signOut(getFirebaseAuth());
            }}
            style={signLinkStyle}
          >
            sign out
          </button>
        </div>

        {profile && (
          <div style={badgeRowStyle}>
            <RankBadge coins={profile.coins} xp={profile.xp} />
          </div>
        )}

        <div style={difficultyRowStyle}>
          {ALL_DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDifficulty(d);
              }}
              style={{
                ...difficultyBtnStyle,
                background: difficulty === d ? '#404060' : '#1d1d28',
                color: difficulty === d ? '#fff' : '#888',
                borderColor: difficulty === d ? '#5a5a80' : '#303040',
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <button type="button" onClick={onPractice} style={primaryBtn}>
          practice (vs {difficulty} bot)
        </button>

        <button
          type="button"
          onClick={() => {
            onHost(generateCode());
          }}
          style={primaryBtn}
        >
          host a match
        </button>

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => {
              setJoinCode(e.target.value.toUpperCase());
            }}
            placeholder="match code"
            maxLength={6}
            style={inputStyle}
          />
          <button
            type="button"
            onClick={() => {
              if (canJoin) onJoin(trimmedCode);
            }}
            disabled={!canJoin}
            style={{ ...primaryBtn, marginTop: 0, opacity: canJoin ? 1 : 0.5 }}
          >
            join
          </button>
        </div>

        <div style={lobbiesPanelStyle}>
          <div style={lobbiesHeaderStyle}>
            <span>open lobbies</span>
            <span style={{ color: '#666', fontSize: 11 }}>
              {lobbyError ? 'offline' : `${lobbies.length.toString()} open`}
            </span>
          </div>
          {lobbies.length === 0 ? (
            <div style={emptyStyle}>
              {lobbyError ? 'server unreachable' : 'no open lobbies — host one'}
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
                    <span style={{ color: '#888', fontSize: 12 }}>
                      {ageLabel(Date.now() - l.openedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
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
  background: '#0e0e14',
  color: '#ddd',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'system-ui, sans-serif',
};

const panelStyle: CSSProperties = {
  background: '#16161e',
  border: '1px solid #303040',
  borderRadius: 8,
  padding: '2.5rem 3rem',
  minWidth: 380,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const titleStyle: CSSProperties = {
  margin: 0,
  fontSize: 32,
  fontWeight: 700,
  letterSpacing: 2,
};

const taglineStyle: CSSProperties = {
  margin: '0 0 1.5rem',
  color: '#888',
  fontSize: 14,
};

const primaryBtn: CSSProperties = {
  marginTop: 8,
  padding: '0.6rem 1rem',
  background: '#2a2a40',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 14,
  textAlign: 'center',
};

const inputStyle: CSSProperties = {
  flex: 1,
  marginTop: 8,
  padding: '0.6rem 1rem',
  background: '#1d1d28',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  fontSize: 14,
  fontFamily: 'ui-monospace, monospace',
  letterSpacing: 4,
  textTransform: 'uppercase',
};

const difficultyRowStyle: CSSProperties = {
  display: 'flex',
  gap: 4,
  marginTop: 16,
};

const difficultyBtnStyle: CSSProperties = {
  flex: 1,
  padding: '0.4rem 0.6rem',
  border: '1px solid #303040',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 12,
  textTransform: 'uppercase',
  letterSpacing: 1,
};

const lobbiesPanelStyle: CSSProperties = {
  marginTop: 24,
  paddingTop: 16,
  borderTop: '1px solid #303040',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const lobbiesHeaderStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  fontSize: 13,
  color: '#aaa',
  textTransform: 'uppercase',
  letterSpacing: 1,
};

const emptyStyle: CSSProperties = {
  color: '#666',
  fontSize: 13,
  padding: '8px 0',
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
  background: '#1d1d28',
  color: '#ddd',
  border: '1px solid #303040',
  borderRadius: 4,
  padding: '0.5rem 0.8rem',
  cursor: 'pointer',
  fontSize: 13,
  textAlign: 'left',
};

const lobbyCodeStyle: CSSProperties = {
  fontFamily: 'ui-monospace, monospace',
  letterSpacing: 4,
};

const authRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 12,
  paddingBottom: 12,
  borderBottom: '1px solid #303040',
};

const badgeRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  marginBottom: 14,
};

const signLinkStyle: CSSProperties = {
  background: 'transparent',
  color: '#888',
  border: 'none',
  cursor: 'pointer',
  fontSize: 13,
  textDecoration: 'underline',
  padding: 0,
};

const nameButtonStyle: CSSProperties = {
  background: 'transparent',
  color: '#ddd',
  border: '1px dashed transparent',
  cursor: 'pointer',
  fontSize: 13,
  padding: '2px 6px',
  borderRadius: 3,
};

const guestTagStyle: CSSProperties = {
  marginLeft: 6,
  fontSize: 11,
  color: '#666',
  fontStyle: 'italic',
};

const nameInputStyle: CSSProperties = {
  background: '#1d1d28',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 3,
  fontSize: 13,
  padding: '2px 6px',
  width: 160,
};
