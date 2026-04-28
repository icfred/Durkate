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
import { Button, Dossier, Input } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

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

  const onBack =
    step.kind === 'enter'
      ? onCancel
      : step.kind === 'register'
        ? () => {
            setStep({ kind: 'choice', username: step.username });
            setError(null);
          }
        : goEnter;
  useKeyboardNav(onBack ? { onBack } : {});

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
      <div style={brandStyle}>DURAK</div>
      <div style={shellStyle}>
        <Dossier id="DOSSIER № 0001" style={dossierStyle}>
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
        </Dossier>
        <div style={footerStyle}>
          PAPERS, PLEASE — DEPARTMENT OF DURAK ACCESS · v1.0
        </div>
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
      title="Welcome to Durak"
      subtitle="Enter your handle. Leave it blank for a randomly assigned codename."
      busy={busy}
      error={error}
    >
      <FieldLabel>Handle</FieldLabel>
      <Input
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
      />
      <ActionRow>
        {onBack && (
          <Button kind="ghost" onClick={onBack}>
            back
          </Button>
        )}
        <Button kind="primary" onClick={submit} disabled={busy}>
          {busy ? '…' : 'submit'}
        </Button>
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
      title="Welcome back"
      subtitle={
        <>
          Handle <Strong>{username}</Strong> is on file. Confirm credentials below.
        </>
      }
      busy={busy}
      error={error}
    >
      <FieldLabel>Password</FieldLabel>
      <Input
        type="password"
        value={pw}
        onChange={(e) => {
          setPw(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="••••••••"
        autoComplete="current-password"
        autoFocus
      />
      <ActionRow>
        <Button kind="ghost" onClick={onBack}>
          back
        </Button>
        <Button kind="ghost" onClick={onForgot}>
          forgot
        </Button>
        <Button kind="primary" onClick={submit} disabled={busy || !pw}>
          {busy ? '…' : 'log in'}
        </Button>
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
      title="Stamp your file"
      subtitle={
        <>
          Handle <Strong>{username}</Strong> is unclaimed. Process as guest, or register and lock it
          in.
        </>
      }
      busy={busy}
      error={error}
    >
      <ActionRow>
        <Button kind="ghost" onClick={onBack}>
          back
        </Button>
        <Button
          kind="secondary"
          onClick={() => {
            void onGuest();
          }}
          disabled={busy}
        >
          continue as guest
        </Button>
        <Button kind="primary" onClick={onRegister} disabled={busy}>
          register
        </Button>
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
      title="Register"
      subtitle={
        <>
          Claiming <Strong>{username}</Strong>. Email is optional — required only for password
          recovery.
        </>
      }
      busy={busy}
      error={localError ?? error}
    >
      <FieldLabel>Email (optional)</FieldLabel>
      <Input
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
        }}
        placeholder="you@example.com"
        autoComplete="email"
      />
      <FieldLabel style={{ marginTop: 8 }}>Password</FieldLabel>
      <Input
        type="password"
        value={pw}
        onChange={(e) => {
          setPw(e.target.value);
        }}
        placeholder="at least 6 characters"
        autoComplete="new-password"
      />
      <Input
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
      />
      <ActionRow>
        <Button kind="ghost" onClick={onBack}>
          back
        </Button>
        <Button kind="primary" onClick={submit} disabled={busy}>
          {busy ? '…' : 'register'}
        </Button>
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
      title="Reset password"
      subtitle="Enter the email on file. A reset link will be dispatched."
      busy={busy}
      error={error}
    >
      <FieldLabel>Email</FieldLabel>
      <Input
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="you@example.com"
        autoComplete="email"
        autoFocus
      />
      <ActionRow>
        <Button kind="ghost" onClick={onBack}>
          back
        </Button>
        <Button kind="primary" onClick={submit} disabled={busy}>
          {busy ? '…' : 'send link'}
        </Button>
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

function FieldLabel({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ ...fieldLabelStyle, ...style }}>{children}</div>;
}

function Strong({ children }: { children: ReactNode }) {
  return <strong style={strongStyle}>{children}</strong>;
}

const pageStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'var(--bureau-100)',
  color: 'var(--fg1)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-typewriter)',
  padding: 24,
  overflow: 'auto',
};

const brandStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 36,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--stamp-red)',
  marginBottom: 18,
  textShadow: '2px 2px 0 var(--bureau-100)',
};

const shellStyle: CSSProperties = {
  width: '100%',
  maxWidth: 480,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: 12,
};

const dossierStyle: CSSProperties = {
  width: '100%',
};

const footerStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
  textAlign: 'center',
};

const titleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-display)',
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
  lineHeight: 'var(--lh-tight)',
};

const subtitleStyle: CSSProperties = {
  margin: '8px 0 18px',
  color: 'var(--ink-70)',
  fontSize: 14,
  lineHeight: 'var(--lh-body)',
};

const inputColStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const fieldLabelStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  textTransform: 'uppercase',
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--ink-70)',
  marginTop: 4,
  marginBottom: 2,
};

const actionRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 8,
  marginTop: 18,
  flexWrap: 'wrap',
};

const errorStyle: CSSProperties = {
  marginTop: 14,
  fontFamily: 'var(--font-typewriter)',
  color: 'var(--stamp-red-ink)',
  fontSize: 13,
  padding: '8px 12px',
  background: 'var(--paper-100)',
  border: '1px solid var(--stamp-red)',
  borderLeft: '3px solid var(--stamp-red)',
};

const strongStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--stamp-red)',
  fontSize: '0.95em',
};
