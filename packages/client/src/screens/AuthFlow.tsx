import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { getFirebaseAuth } from '../auth/firebase';
import { generateRandomUsername, syntheticEmail, validateUsername } from '../auth/usernames';
import { lookupUsername } from '../auth/usernameLookup';
import { createUserProfile } from '../auth/profileSetup';

type Step =
  | { kind: 'enter' }
  | { kind: 'login'; username: string }
  | { kind: 'choice'; username: string }
  | { kind: 'register'; username: string }
  | { kind: 'forgot' };

interface AuthFlowProps {
  /** When omitted, the entry panel hides its 'back' button (no fallback route). */
  readonly onCancel?: () => void;
}

const humanizeAuthError = (err: unknown): string => {
  if (!(err instanceof Error)) return 'unknown error';
  const code = (err as { code?: string }).code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'invalid email';
    case 'auth/weak-password':
      return 'password must be at least 6 characters';
    case 'auth/email-already-in-use':
      return 'this username is already registered';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'wrong password';
    case 'auth/user-not-found':
      return 'account not found';
    case 'auth/too-many-requests':
      return 'too many attempts; try again later';
    case 'auth/network-request-failed':
      return 'network error; check your connection';
    default:
      return err.message;
  }
};

export function AuthFlow({ onCancel }: AuthFlowProps) {
  const [step, setStep] = useState<Step>({ kind: 'enter' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goEnter = () => {
    setStep({ kind: 'enter' });
    setError(null);
  };

  const submitUsername = async (raw: string): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      const finalName = raw.trim() === '' ? generateRandomUsername() : raw.trim();
      const v = validateUsername(finalName);
      if (!v.ok) {
        setError(v.reason ?? 'invalid username');
        return;
      }
      const lookup = await lookupUsername(finalName);
      if (lookup.taken) {
        setStep({ kind: 'login', username: finalName });
      } else {
        setStep({ kind: 'choice', username: finalName });
      }
    } catch (e) {
      setError(humanizeAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = async (username: string, password: string): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, syntheticEmail(username), password);
      // Auth listener routes away.
    } catch (e) {
      setError(humanizeAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const submitGuest = async (username: string): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const cred = await signInAnonymously(auth);
      await createUserProfile({
        uid: cred.user.uid,
        displayName: username,
        isGuest: true,
      });
    } catch (e) {
      setError(humanizeAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const submitRegister = async (
    username: string,
    email: string,
    password: string,
  ): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const cred = await createUserWithEmailAndPassword(auth, syntheticEmail(username), password);
      await createUserProfile({
        uid: cred.user.uid,
        displayName: username,
        username,
        ...(email && { email }),
        isGuest: false,
      });
    } catch (e) {
      setError(humanizeAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const submitForgot = async (email: string): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, email);
      setError('reset email sent — check your inbox');
    } catch (e) {
      setError(humanizeAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={pageStyle}>
      <div style={panelStyle}>
        {step.kind === 'enter' && (
          <EnterPanel
            busy={busy}
            error={error}
            onSubmit={submitUsername}
            {...(onCancel && { onBack: onCancel })}
          />
        )}
        {step.kind === 'login' && (
          <LoginPanel
            username={step.username}
            busy={busy}
            error={error}
            onSubmit={(pw) => submitLogin(step.username, pw)}
            onBack={goEnter}
            onForgot={() => {
              setStep({ kind: 'forgot' });
              setError(null);
            }}
          />
        )}
        {step.kind === 'choice' && (
          <ChoicePanel
            username={step.username}
            busy={busy}
            error={error}
            onBack={goEnter}
            onGuest={() => submitGuest(step.username)}
            onRegister={() => {
              setStep({ kind: 'register', username: step.username });
              setError(null);
            }}
          />
        )}
        {step.kind === 'register' && (
          <RegisterPanel
            username={step.username}
            busy={busy}
            error={error}
            onSubmit={(email, pw) => submitRegister(step.username, email, pw)}
            onBack={() => {
              setStep({ kind: 'choice', username: step.username });
              setError(null);
            }}
          />
        )}
        {step.kind === 'forgot' && (
          <ForgotPanel busy={busy} error={error} onSubmit={submitForgot} onBack={goEnter} />
        )}
      </div>
    </div>
  );
}

// ─── Panels ─────────────────────────────────────────────────────────────

interface PanelCommon {
  readonly busy: boolean;
  readonly error: string | null;
}

function EnterPanel({
  busy,
  error,
  onSubmit,
  onBack,
}: PanelCommon & { onSubmit: (raw: string) => Promise<void> | void; onBack?: () => void }) {
  const [val, setVal] = useState('');
  const submit = () => {
    void onSubmit(val);
  };
  return (
    <Form
      title="welcome to durak"
      subtitle="enter a username to join, or leave it blank to get a random one"
      busy={busy}
      error={error}
    >
      <input
        type="text"
        value={val}
        onChange={(e) => {
          setVal(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="username"
        autoComplete="username"
        maxLength={20}
        autoFocus
        style={inputStyle}
      />
      <ActionRow>
        {onBack && (
          <button type="button" onClick={onBack} style={linkBtn}>
            back
          </button>
        )}
        <button type="button" onClick={submit} disabled={busy} style={primaryBtn}>
          {busy ? '…' : 'join'}
        </button>
      </ActionRow>
    </Form>
  );
}

function LoginPanel({
  username,
  busy,
  error,
  onSubmit,
  onBack,
  onForgot,
}: PanelCommon & {
  username: string;
  onSubmit: (password: string) => Promise<void> | void;
  onBack: () => void;
  onForgot: () => void;
}) {
  const [pw, setPw] = useState('');
  const submit = () => {
    if (!pw) return;
    void onSubmit(pw);
  };
  return (
    <Form
      title="welcome back"
      subtitle={
        <>
          the username <Strong>{username}</Strong> is registered. enter your password to log in.
        </>
      }
      busy={busy}
      error={error}
    >
      <input
        type="password"
        value={pw}
        onChange={(e) => {
          setPw(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="password"
        autoComplete="current-password"
        autoFocus
        style={inputStyle}
      />
      <ActionRow>
        <button type="button" onClick={onBack} style={linkBtn}>
          back
        </button>
        <button type="button" onClick={onForgot} style={linkBtn}>
          forgot
        </button>
        <button type="button" onClick={submit} disabled={busy || !pw} style={primaryBtn}>
          {busy ? '…' : 'log in'}
        </button>
      </ActionRow>
    </Form>
  );
}

function ChoicePanel({
  username,
  busy,
  error,
  onBack,
  onGuest,
  onRegister,
}: PanelCommon & {
  username: string;
  onBack: () => void;
  onGuest: () => Promise<void> | void;
  onRegister: () => void;
}) {
  return (
    <Form
      title="want to join?"
      subtitle={
        <>
          the nickname <Strong>{username}</Strong> hasn't been registered. claim it as yours?
        </>
      }
      busy={busy}
      error={error}
    >
      <ActionRow>
        <button type="button" onClick={onBack} style={linkBtn}>
          back
        </button>
        <button
          type="button"
          onClick={() => {
            void onGuest();
          }}
          disabled={busy}
          style={secondaryBtn}
        >
          continue as guest
        </button>
        <button type="button" onClick={onRegister} disabled={busy} style={primaryBtn}>
          register
        </button>
      </ActionRow>
    </Form>
  );
}

function RegisterPanel({
  username,
  busy,
  error,
  onSubmit,
  onBack,
}: PanelCommon & {
  username: string;
  onSubmit: (email: string, password: string) => Promise<void> | void;
  onBack: () => void;
}) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = () => {
    setLocalError(null);
    if (pw.length < 6) {
      setLocalError('password must be at least 6 characters');
      return;
    }
    if (pw !== confirm) {
      setLocalError('passwords do not match');
      return;
    }
    if (email && !email.includes('@')) {
      setLocalError('invalid email');
      return;
    }
    void onSubmit(email.trim(), pw);
  };

  return (
    <Form
      title="let's set you up"
      subtitle={
        <>
          claiming <Strong>{username}</Strong>. email is optional but lets you reset a forgotten
          password later.
        </>
      }
      busy={busy}
      error={localError ?? error}
    >
      <input
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
        }}
        placeholder="email (optional)"
        autoComplete="email"
        style={inputStyle}
      />
      <input
        type="password"
        value={pw}
        onChange={(e) => {
          setPw(e.target.value);
        }}
        placeholder="password"
        autoComplete="new-password"
        style={inputStyle}
      />
      <input
        type="password"
        value={confirm}
        onChange={(e) => {
          setConfirm(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="confirm password"
        autoComplete="new-password"
        style={inputStyle}
      />
      <ActionRow>
        <button type="button" onClick={onBack} style={linkBtn}>
          back
        </button>
        <button type="button" onClick={submit} disabled={busy} style={primaryBtn}>
          {busy ? '…' : 'register'}
        </button>
      </ActionRow>
    </Form>
  );
}

function ForgotPanel({
  busy,
  error,
  onSubmit,
  onBack,
}: PanelCommon & {
  onSubmit: (email: string) => Promise<void> | void;
  onBack: () => void;
}) {
  const [email, setEmail] = useState('');
  const submit = () => {
    if (!email.includes('@')) return;
    void onSubmit(email.trim());
  };
  return (
    <Form
      title="reset password"
      subtitle="enter the email you registered with. we'll send a reset link."
      busy={busy}
      error={error}
    >
      <input
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="email"
        autoComplete="email"
        autoFocus
        style={inputStyle}
      />
      <ActionRow>
        <button type="button" onClick={onBack} style={linkBtn}>
          back
        </button>
        <button type="button" onClick={submit} disabled={busy} style={primaryBtn}>
          {busy ? '…' : 'send reset link'}
        </button>
      </ActionRow>
    </Form>
  );
}

// ─── Shared bits ────────────────────────────────────────────────────────

function Form({
  title,
  subtitle,
  error,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  busy: boolean;
  error: string | null;
  children: ReactNode;
}) {
  return (
    <>
      <h1 style={titleStyle}>{title}</h1>
      <p style={subtitleStyle}>{subtitle}</p>
      <div style={inputColStyle}>{children}</div>
      {error && <div style={errorStyle}>{error}</div>}
    </>
  );
}

function ActionRow({ children }: { children: ReactNode }) {
  return <div style={actionRowStyle}>{children}</div>;
}

function Strong({ children }: { children: ReactNode }) {
  return <strong style={{ color: '#ddd', fontWeight: 600 }}>{children}</strong>;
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
  minWidth: 380,
  maxWidth: 460,
};

const titleStyle: CSSProperties = {
  margin: 0,
  fontSize: 24,
  fontWeight: 700,
  letterSpacing: 1,
  textTransform: 'uppercase',
};

const subtitleStyle: CSSProperties = {
  margin: '0.5rem 0 1.5rem',
  color: '#888',
  fontSize: 14,
  lineHeight: 1.4,
};

const inputColStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const inputStyle: CSSProperties = {
  padding: '0.6rem 1rem',
  background: '#1d1d28',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  fontSize: 14,
};

const actionRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 8,
  marginTop: 16,
};

const primaryBtn: CSSProperties = {
  padding: '0.5rem 1.2rem',
  background: '#2a2a40',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 14,
  textTransform: 'uppercase',
  letterSpacing: 1,
};

const secondaryBtn: CSSProperties = {
  padding: '0.5rem 1rem',
  background: '#1d1d28',
  color: '#ccc',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 13,
};

const linkBtn: CSSProperties = {
  background: 'transparent',
  color: '#888',
  border: 'none',
  cursor: 'pointer',
  fontSize: 13,
  textDecoration: 'underline',
  padding: '0.3rem 0.5rem',
};

const errorStyle: CSSProperties = {
  marginTop: 12,
  color: '#e5484d',
  fontSize: 13,
  padding: '0.4rem 0.7rem',
  background: 'rgba(229, 72, 77, 0.1)',
  borderRadius: 4,
};
