import { useState, type CSSProperties } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirebaseAuth } from '../auth/firebase';

type Mode = 'signup' | 'signin';

interface AuthScreenProps {
  readonly onCancel: () => void;
}

const humanizeError = (err: unknown): string => {
  if (!(err instanceof Error)) return 'unknown error';
  const code = (err as { code?: string }).code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'invalid email';
    case 'auth/weak-password':
      return 'password must be at least 6 characters';
    case 'auth/email-already-in-use':
      return 'email already in use';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'wrong email or password';
    case 'auth/user-not-found':
      return 'no account found';
    case 'auth/too-many-requests':
      return 'too many attempts; try again later';
    case 'auth/network-request-failed':
      return 'network error; check your connection';
    default:
      return err.message;
  }
};

export function AuthScreen({ onCancel }: AuthScreenProps) {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canSubmit = email.includes('@') && password.length >= 6 && !busy;

  const submit = () => {
    if (!canSubmit) return;
    setError(null);
    setBusy(true);
    const auth = getFirebaseAuth();
    const op =
      mode === 'signup'
        ? createUserWithEmailAndPassword(auth, email, password)
        : signInWithEmailAndPassword(auth, email, password);
    op.then(() => {
      // Auth state listener routes away.
    })
      .catch((e: unknown) => {
        setError(humanizeError(e));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <div style={pageStyle}>
      <div style={panelStyle}>
        <h1 style={titleStyle}>durak</h1>
        <h2 style={subtitleStyle}>{mode === 'signup' ? 'create account' : 'sign in'}</h2>

        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
          }}
          placeholder="email"
          autoComplete="email"
          style={inputStyle}
        />
        <input
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          placeholder="password"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          style={inputStyle}
        />

        {error && <div style={errorStyle}>{error}</div>}

        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          style={{ ...primaryBtn, opacity: canSubmit ? 1 : 0.5 }}
        >
          {busy ? '…' : mode === 'signup' ? 'create account' : 'sign in'}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === 'signup' ? 'signin' : 'signup'));
            setError(null);
          }}
          style={linkBtn}
        >
          {mode === 'signup' ? 'have an account? sign in' : 'new here? create account'}
        </button>

        <button type="button" onClick={onCancel} style={linkBtn}>
          back to menu
        </button>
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

const subtitleStyle: CSSProperties = {
  margin: '0 0 1.5rem',
  color: '#888',
  fontSize: 14,
  fontWeight: 400,
};

const inputStyle: CSSProperties = {
  marginTop: 8,
  padding: '0.6rem 1rem',
  background: '#1d1d28',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  fontSize: 14,
};

const primaryBtn: CSSProperties = {
  marginTop: 16,
  padding: '0.6rem 1rem',
  background: '#2a2a40',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 14,
};

const linkBtn: CSSProperties = {
  marginTop: 4,
  padding: '0.4rem 0',
  background: 'transparent',
  color: '#888',
  border: 'none',
  cursor: 'pointer',
  fontSize: 13,
  textDecoration: 'underline',
};

const errorStyle: CSSProperties = {
  color: '#e5484d',
  fontSize: 13,
  marginTop: 8,
  padding: '0.4rem 0.7rem',
  background: 'rgba(229, 72, 77, 0.1)',
  borderRadius: 4,
};
