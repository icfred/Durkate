import type { CSSProperties } from 'react';
import { useUserProfile } from '../auth/useUserProfile';
import { RankBadge } from '../ui/RankBadge';
import { MenuTile } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

export type HubKey = 'quickplay' | 'offline' | 'online' | 'cosmetics' | 'settings';

interface MenuScreenProps {
  readonly onQuickplay: () => void;
  readonly onOffline: () => void;
  readonly onOnline: () => void;
  readonly onCosmetics: () => void;
  readonly onSettings: () => void;
  readonly initialFocus?: HubKey;
}

export function MenuScreen({
  onQuickplay,
  onOffline,
  onOnline,
  onCosmetics,
  onSettings,
  initialFocus = 'quickplay',
}: MenuScreenProps) {
  const { profile } = useUserProfile();

  useKeyboardNav();

  return (
    <div style={pageStyle} className="menu-screen">
      <header style={topBarStyle}>
        <span style={brandStyle}>DURAK</span>
        <span style={topBarSpacer} />
        {profile && (
          <>
            <span style={coinsStyle}>{profile.coins.toLocaleString()} ₽</span>
            <RankBadge coins={profile.coins} xp={profile.xp} size="small" />
          </>
        )}
        <span style={handleStyle}>
          {profile?.displayName ?? '…'}
          {profile?.isGuest && <span style={guestTagStyle}> · guest</span>}
        </span>
      </header>

      <main style={mainStyle}>
        <div style={hubStyle}>
          <MenuTile
            tone="red"
            badge="QP"
            title="Quickplay"
            subtitle="jump straight into a bot match"
            onClick={onQuickplay}
            autoFocus={initialFocus === 'quickplay'}
          />
          <MenuTile
            tone="paper"
            badge="1P"
            title="Offline"
            subtitle="practice against bots, pick difficulty"
            onClick={onOffline}
            autoFocus={initialFocus === 'offline'}
          />
          <MenuTile
            tone="teal"
            badge="MP"
            title="Online"
            subtitle="host or join a networked match"
            onClick={onOnline}
            autoFocus={initialFocus === 'online'}
          />
          <MenuTile
            tone="ochre"
            badge="WR"
            title="Cosmetics"
            subtitle="wardrobe and supply crates"
            onClick={onCosmetics}
            autoFocus={initialFocus === 'cosmetics'}
          />
          <MenuTile
            tone="bureau"
            badge="CFG"
            title="Settings"
            subtitle="profile, sign out, preferences"
            onClick={onSettings}
            autoFocus={initialFocus === 'settings'}
          />
        </div>
        <div style={footerHintStyle}>↑↓ navigate · enter select · esc back</div>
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

const brandStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 18,
  letterSpacing: 'var(--ls-stamp)',
  color: 'var(--stamp-red)',
};

const topBarSpacer: CSSProperties = { flex: 1 };

const coinsStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  color: 'var(--ochre-light)',
  letterSpacing: 'var(--ls-mono)',
};

const handleStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  color: 'var(--fg1)',
  letterSpacing: '0.06em',
  textTransform: 'none',
};

const guestTagStyle: CSSProperties = {
  color: 'var(--fg3)',
  fontStyle: 'italic',
};

const mainStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-start',
  padding: '40px 24px 24px',
  gap: 24,
};

const hubStyle: CSSProperties = {
  width: '100%',
  maxWidth: 720,
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
};

const footerHintStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
};
