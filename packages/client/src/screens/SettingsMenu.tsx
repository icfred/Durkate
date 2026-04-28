import { useState, type CSSProperties } from 'react';
import { signOut } from 'firebase/auth';
import { getFirebaseAuth } from '../auth/firebase';
import { useUserProfile } from '../auth/useUserProfile';
import { Button, Input, Panel } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

interface SettingsMenuProps {
  readonly onBack: () => void;
}

export function SettingsMenu({ onBack }: SettingsMenuProps) {
  const { profile, updateDisplayName } = useUserProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  useKeyboardNav({ onBack });

  const beginEdit = () => {
    setDraft(profile?.displayName ?? '');
    setEditing(true);
  };

  const commit = () => {
    void updateDisplayName(draft);
    setEditing(false);
  };

  const cancel = () => {
    setEditing(false);
  };

  return (
    <div style={pageStyle} className="menu-screen">
      <header style={topBarStyle}>
        <Button kind="ghost" onClick={onBack}>
          ← back
        </Button>
        <span style={brandTitleStyle}>SETTINGS</span>
        <span style={topBarSpacer} />
      </header>

      <main style={mainStyle}>
        <Panel title="Profile" style={sectionStyle}>
          <div style={fieldStyle}>
            <div style={labelStyle}>Display name</div>
            {editing ? (
              <div style={editRowStyle}>
                <Input
                  variant="bureau"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commit();
                    else if (e.key === 'Escape') {
                      e.stopPropagation();
                      cancel();
                    }
                  }}
                  maxLength={20}
                  autoFocus
                />
                <Button kind="primary" onClick={commit}>
                  save
                </Button>
                <Button kind="ghost" onClick={cancel}>
                  cancel
                </Button>
              </div>
            ) : (
              <div style={editRowStyle}>
                <div style={valueStyle}>
                  {profile?.displayName ?? '…'}
                  {profile?.isGuest && <span style={guestTagStyle}> · guest</span>}
                </div>
                <Button kind="secondary" onClick={beginEdit} autoFocus>
                  rename
                </Button>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Account" style={sectionStyle}>
          <div style={fieldStyle}>
            <div style={labelStyle}>Session</div>
            <div style={editRowStyle}>
              <div style={mutedNoteStyle}>
                {profile?.isGuest
                  ? 'guest session — register a handle to lock your progress'
                  : 'logged in'}
              </div>
              <Button
                kind="warning"
                onClick={() => {
                  void signOut(getFirebaseAuth());
                }}
              >
                sign out
              </Button>
            </div>
          </div>
        </Panel>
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
  padding: '32px 24px 24px',
  gap: 16,
};

const sectionStyle: CSSProperties = {
  width: '100%',
  maxWidth: 480,
};

const fieldStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const labelStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
};

const editRowStyle: CSSProperties = {
  display: 'flex',
  gap: 8,
  alignItems: 'center',
  flexWrap: 'wrap',
};

const valueStyle: CSSProperties = {
  flex: 1,
  fontFamily: 'var(--font-mono)',
  fontSize: 14,
  color: 'var(--fg1)',
  background: 'var(--bureau-90)',
  border: '1px solid var(--bureau-60)',
  padding: '10px 14px',
  borderRadius: 'var(--r-2)',
};

const guestTagStyle: CSSProperties = {
  color: 'var(--fg3)',
  fontStyle: 'italic',
};

const mutedNoteStyle: CSSProperties = {
  flex: 1,
  fontFamily: 'var(--font-typewriter)',
  fontSize: 13,
  color: 'var(--fg2)',
};
