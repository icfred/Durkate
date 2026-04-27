import { useState, type CSSProperties } from 'react';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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
  const [joinCode, setJoinCode] = useState('');
  const trimmedCode = joinCode.trim().toUpperCase();
  const canJoin = trimmedCode.length >= 4;

  return (
    <div style={pageStyle}>
      <div style={panelStyle}>
        <h1 style={titleStyle}>durak</h1>
        <p style={taglineStyle}>fast, snappy, online.</p>

        <button type="button" onClick={onPractice} style={primaryBtn}>
          practice (vs bot)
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
      </div>
    </div>
  );
}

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
  minWidth: 360,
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
