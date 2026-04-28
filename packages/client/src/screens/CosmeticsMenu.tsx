import type { CSSProperties } from 'react';
import { LOOTBOX_COST_COINS } from '@durak/shared';
import { useUserProfile } from '../auth/useUserProfile';
import { Button, MenuTile } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

interface CosmeticsMenuProps {
  readonly onWardrobe: () => void;
  readonly onLootbox: () => void;
  readonly onBack: () => void;
}

export function CosmeticsMenu({ onWardrobe, onLootbox, onBack }: CosmeticsMenuProps) {
  const { profile } = useUserProfile();
  const coins = profile?.coins ?? 0;

  useKeyboardNav({ onBack });

  return (
    <div style={pageStyle} className="menu-screen">
      <header style={topBarStyle}>
        <Button kind="ghost" onClick={onBack}>
          ← back
        </Button>
        <span style={brandTitleStyle}>COSMETICS</span>
        <span style={topBarSpacer} />
        <span style={coinsStyle}>{coins.toLocaleString()} ₽</span>
      </header>

      <main style={mainStyle}>
        <div style={hubStyle}>
          <MenuTile
            tone="paper"
            badge="WR"
            title="Wardrobe"
            subtitle="browse owned cosmetics, equip a look"
            onClick={onWardrobe}
            autoFocus
          />
          <MenuTile
            tone="ochre"
            badge="LB"
            title="Lootbox"
            subtitle={`open a supply crate · ${LOOTBOX_COST_COINS.toString()} ₽ each`}
            onClick={onLootbox}
          />
        </div>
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

const coinsStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  color: 'var(--ochre-light)',
  letterSpacing: 'var(--ls-mono)',
};

const mainStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: '40px 24px 24px',
};

const hubStyle: CSSProperties = {
  width: '100%',
  maxWidth: 720,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};
