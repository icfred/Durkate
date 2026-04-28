import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { findCosmetic, LOOTBOX_COST_COINS, type Rarity } from '@durak/shared';
import { useUserProfile } from '../auth/useUserProfile';
import { postLootboxPurchase, type LootboxPurchaseResponse } from '../economy/api';
import { Button } from '../ui/ds';
import { useEarnings } from '../ui/EarningsToast';
import { useKeyboardNav } from '../ui/useKeyboardNav';
import { useSfx } from '../audio/useSfx';

interface LootboxScreenProps {
  readonly onExit: () => void;
}

export function LootboxScreen({ onExit }: LootboxScreenProps) {
  const { profile } = useUserProfile();
  const earnings = useEarnings();
  const sfx = useSfx();
  const [reveal, setReveal] = useState<LootboxPurchaseResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const coins = profile?.coins ?? 0;
  const canAfford = coins >= LOOTBOX_COST_COINS;

  const purchase = useCallback(() => {
    setError(null);
    setBusy(true);
    setReveal(null);
    sfx('lootbox-open');
    postLootboxPurchase()
      .then((res) => {
        setReveal(res);
        if ('refunded' in res) {
          earnings.push(0, 0);
        }
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'purchase failed');
      })
      .finally(() => {
        setBusy(false);
      });
  }, [earnings, sfx]);

  // Reveal chime: rarity-tiered. Fires when a non-refund reveal lands.
  useEffect(() => {
    if (!reveal || 'refunded' in reveal) return;
    const id =
      reveal.rarity === 'epic'
        ? 'lootbox-reveal-epic'
        : reveal.rarity === 'rare'
          ? 'lootbox-reveal-rare'
          : 'lootbox-reveal-common';
    sfx(id);
  }, [reveal, sfx]);

  useKeyboardNav({ onBack: onExit });

  return (
    <div style={pageStyle}>
      <header style={topBarStyle}>
        <span style={brandStyle}>LOOTBOX</span>
        <span style={{ flex: 1 }} />
        <span style={costStyle}>
          {coins.toLocaleString()} ₽ &middot; cost {LOOTBOX_COST_COINS} ₽
        </span>
        <Button kind="ghost" onClick={onExit}>
          back
        </Button>
      </header>

      <main style={mainStyle}>
        {reveal ? (
          <RevealCard reveal={reveal} />
        ) : (
          <EmptyCrate canAfford={canAfford} cost={LOOTBOX_COST_COINS} />
        )}
        {error && <div style={errorStyle}>{error}</div>}
        <div style={actionRowStyle}>
          {reveal && (
            <Button kind="ghost" onClick={onExit}>
              wardrobe
            </Button>
          )}
          <Button
            kind="primary"
            onClick={purchase}
            disabled={busy || !canAfford}
            autoFocus
          >
            {busy
              ? 'opening…'
              : !canAfford
                ? 'not enough coins'
                : reveal
                  ? 'open another'
                  : `open · ${LOOTBOX_COST_COINS} ₽`}
          </Button>
        </div>
      </main>
    </div>
  );
}

interface RevealProps {
  readonly reveal: LootboxPurchaseResponse;
}

function RevealCard({ reveal }: RevealProps) {
  if ('refunded' in reveal) {
    return (
      <div style={dossierStyle}>
        <div style={refundTitle}>POOL EXHAUSTED</div>
        <div style={refundBody}>
          You already own every cosmetic in the pool. The {LOOTBOX_COST_COINS} ₽ has
          been refunded.
        </div>
      </div>
    );
  }
  const cosmetic = findCosmetic(reveal.itemId);
  const halo = HALO[reveal.rarity];
  // Avatars composite over a per-rarity background sprite so the lootbox
  // reveal shows the AI-generated rarity art behind the character. Other
  // cosmetics already carry their own decoration so they stay on bureau.
  const isAvatar = reveal.category === 'avatar';
  const frameBg = isAvatar
    ? `url('/sprites/bg_${reveal.rarity}.png')`
    : 'var(--bureau-100)';

  return (
    <>
      <style>{slamKeyframes}</style>
      <div style={dossierStyle}>
        <div style={revealLabel}>NEW UNLOCK</div>
        <div
          key={reveal.itemId}
          style={{
            ...spriteFrame,
            borderColor: halo.border,
            boxShadow: halo.shadow,
            background: frameBg,
            backgroundSize: '100% 100%',
            backgroundRepeat: 'no-repeat',
          }}
        >
          <img
            className="sprite"
            src={cosmetic?.spritePath ?? `/sprites/${reveal.itemId}.png`}
            alt={cosmetic?.name ?? reveal.itemId}
            style={{
              ...spriteStyle,
              ...(isAvatar && { objectPosition: 'center bottom', maxHeight: '100%' }),
            }}
          />
        </div>
        <div style={nameStyle}>{cosmetic?.name ?? reveal.itemId}</div>
        <div style={categoryStyle}>{labelFor(reveal.category)}</div>
        <div style={{ ...rarityChipStyle, color: halo.text, borderColor: halo.border }}>
          {reveal.rarity.toUpperCase()}
        </div>
      </div>
    </>
  );
}

function EmptyCrate({
  canAfford,
  cost,
}: {
  readonly canAfford: boolean;
  readonly cost: number;
}) {
  return (
    <div style={dossierStyle}>
      <div style={refundTitle}>SUPPLY CRATE</div>
      <div style={crateBody}>
        Unmarked. Sealed. Bureau-issued. {cost} ₽ to open one — drops range from
        common stationery to epic propaganda. No duplicates.
      </div>
      {!canAfford && (
        <div style={hintStyle}>
          You can earn coins by completing matches and claiming the daily stipend.
        </div>
      )}
    </div>
  );
}

const labelFor = (category: string): string => {
  switch (category) {
    case 'avatar':
      return 'Avatar';
    case 'background':
      return 'Background';
    case 'cardBack':
      return 'Card Back';
    case 'cardFace':
      return 'Card Front';
    case 'felt':
      return 'Table Felt';
    case 'emote':
      return 'Emote';
    default:
      return category;
  }
};

const HALO: Record<Rarity, { border: string; text: string; shadow: string }> = {
  common: {
    border: 'var(--ink-100)',
    text: 'var(--ink-90)',
    shadow: 'var(--sh-paper-lg)',
  },
  rare: {
    border: 'var(--teal)',
    text: 'var(--teal-dark)',
    shadow: '0 0 0 3px var(--teal), var(--sh-paper-lg)',
  },
  epic: {
    border: 'var(--stamp-red)',
    text: 'var(--stamp-red-dark)',
    shadow: '0 0 0 3px var(--stamp-red), 0 0 0 6px var(--stamp-red-dark), var(--sh-paper-lg)',
  },
};

const slamKeyframes = `
@keyframes lootbox-slam {
  0%   { transform: scale(2.4) rotate(-8deg); opacity: 0; }
  18%  { transform: scale(0.94) rotate(-3deg); opacity: 1; }
  30%  { transform: scale(1) rotate(-3deg); opacity: 1; }
  100% { transform: scale(1) rotate(-3deg); opacity: 1; }
}
`;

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
  color: 'var(--ochre)',
};

const costStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  color: 'var(--fg2)',
  letterSpacing: 'var(--ls-mono)',
};

const mainStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '32px 24px 48px',
  gap: 18,
};

const dossierStyle: CSSProperties = {
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  border: '1px solid var(--ink-100)',
  boxShadow: 'var(--sh-paper-lg)',
  padding: '32px 40px 36px',
  minWidth: 360,
  maxWidth: 480,
  textAlign: 'center',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16,
  animation: 'lootbox-slam 0.42s var(--ease-stamp) forwards',
};

const revealLabel: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 14,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--stamp-red-ink)',
};

const refundTitle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 24,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
};

const refundBody: CSSProperties = {
  fontFamily: 'var(--font-typewriter)',
  fontSize: 14,
  lineHeight: 'var(--lh-body)',
  color: 'var(--ink-70)',
};

const crateBody: CSSProperties = {
  ...refundBody,
  textAlign: 'center',
};

const hintStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--ink-70)',
  fontStyle: 'italic',
};

const spriteFrame: CSSProperties = {
  width: 200,
  height: 200,
  background: 'var(--bureau-100)',
  border: '2px solid',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  imageRendering: 'pixelated',
};

const spriteStyle: CSSProperties = {
  maxWidth: '92%',
  maxHeight: '92%',
  objectFit: 'contain',
};

const nameStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 28,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
  lineHeight: 1,
};

const categoryStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--ink-70)',
};

const rarityChipStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  border: '1px solid',
  padding: '3px 10px',
  background: 'rgba(0,0,0,0.04)',
};

const actionRowStyle: CSSProperties = {
  display: 'flex',
  gap: 8,
  alignItems: 'center',
};

const errorStyle: CSSProperties = {
  fontFamily: 'var(--font-typewriter)',
  color: 'var(--stamp-red-ink)',
  fontSize: 13,
  padding: '8px 12px',
  background: 'var(--paper-100)',
  border: '1px solid var(--stamp-red)',
  borderLeft: '3px solid var(--stamp-red)',
  maxWidth: 480,
};
