import { useMemo, useState, type CSSProperties } from 'react';
import {
  CATALOGUE,
  type Category,
  type Cosmetic,
  type Rarity,
} from '@durak/shared';
import { useUserProfile } from '../auth/useUserProfile';
import { useInventory } from '../cosmetics/useInventory';
import { Button } from '../ui/ds';
import { useKeyboardNav } from '../ui/useKeyboardNav';

interface CatalogueScreenProps {
  readonly onExit: () => void;
}

const CATEGORY_LABEL: Record<Category, string> = {
  avatar: 'Avatars',
  cardBack: 'Card Backs',
  banner: 'Banner Frames',
  felt: 'Table Felts',
  emote: 'Emotes',
};

const CATEGORY_TABS: readonly Category[] = [
  'avatar',
  'cardBack',
  'banner',
  'felt',
  'emote',
];

const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
};

const RARITY_TONE: Record<Rarity, { fg: string; border: string; bg: string }> = {
  common: {
    fg: 'var(--ink-70)',
    border: 'var(--ink-60)',
    bg: 'rgba(122, 110, 87, 0.12)',
  },
  rare: {
    fg: 'var(--teal-dark)',
    border: 'var(--teal)',
    bg: 'rgba(74, 122, 122, 0.12)',
  },
  epic: {
    fg: 'var(--stamp-red-dark)',
    border: 'var(--stamp-red)',
    bg: 'rgba(177, 58, 48, 0.12)',
  },
};

const FRAME_DIMS: Record<Category, { w: number; h: number }> = {
  avatar: { w: 96, h: 96 },
  cardBack: { w: 96, h: 134 },
  banner: { w: 200, h: 56 },
  felt: { w: 200, h: 120 },
  emote: { w: 96, h: 96 },
};

export function CatalogueScreen({ onExit }: CatalogueScreenProps) {
  const { profile, equipCosmetic } = useUserProfile();
  const { owned } = useInventory();
  const [activeTab, setActiveTab] = useState<Category>('avatar');

  const items = useMemo(
    () => CATALOGUE.filter((c) => c.category === activeTab),
    [activeTab],
  );

  const equipped = profile?.equippedCosmetics;

  const equippedForCategory = (cat: Category): string | undefined => {
    if (!equipped) return undefined;
    if (cat === 'emote') return undefined;
    return equipped[cat];
  };

  const ownedCount = useMemo(
    () => CATALOGUE.filter((c) => owned.has(c.id)).length,
    [owned],
  );

  const onEquip = (item: Cosmetic) => {
    if (item.category === 'emote') return;
    void equipCosmetic(item.category, item.id);
  };

  useKeyboardNav({ onBack: onExit });

  return (
    <div style={pageStyle}>
      <header style={topBarStyle}>
        <span style={brandStyle}>WARDROBE</span>
        <span style={topBarSpacer} />
        <span style={countStyle}>
          {ownedCount.toString()} / {CATALOGUE.length.toString()} owned
        </span>
        <Button kind="ghost" onClick={onExit}>
          back
        </Button>
      </header>

      <div style={tabRowStyle}>
        {CATEGORY_TABS.map((cat) => {
          const active = activeTab === cat;
          return (
            <button
              key={cat}
              type="button"
              autoFocus={cat === 'avatar'}
              onClick={() => {
                setActiveTab(cat);
              }}
              style={{
                ...tabStyle,
                background: active ? 'var(--paper-90)' : 'var(--bureau-80)',
                color: active ? 'var(--ink-100)' : 'var(--fg2)',
                borderColor: active ? 'var(--ink-100)' : 'var(--bureau-60)',
                boxShadow: active ? 'var(--sh-paper)' : 'none',
              }}
            >
              {CATEGORY_LABEL[cat]}
            </button>
          );
        })}
      </div>

      <main style={dossierStyle}>
        <div style={sectionDescStyle}>{descriptionFor(activeTab)}</div>
        <div style={gridStyle}>
          {items.map((item) => {
            const isOwned = owned.has(item.id);
            const isEquipped = equippedForCategory(item.category) === item.id;
            return (
              <CatalogueCard
                key={item.id}
                item={item}
                owned={isOwned}
                equipped={isEquipped}
                onEquip={() => {
                  onEquip(item);
                }}
              />
            );
          })}
        </div>
      </main>
    </div>
  );
}

interface CardProps {
  readonly item: Cosmetic;
  readonly owned: boolean;
  readonly equipped: boolean;
  readonly onEquip: () => void;
}

function CatalogueCard({ item, owned, equipped, onEquip }: CardProps) {
  const tone = RARITY_TONE[item.rarity];
  const dims = FRAME_DIMS[item.category];
  const isEmote = item.category === 'emote';

  return (
    <div style={{ ...itemCardStyle, opacity: owned ? 1 : 0.6 }}>
      <div
        style={{
          ...frameStyle,
          width: dims.w,
          height: dims.h,
          borderColor: equipped ? 'var(--ochre)' : 'var(--ink-100)',
          boxShadow: equipped ? '0 0 0 2px var(--ochre)' : 'var(--sh-paper)',
        }}
      >
        <img
          className="sprite"
          src={item.spritePath}
          alt={item.name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            filter: owned ? 'none' : 'grayscale(0.85) brightness(0.7)',
          }}
        />
        {!owned && <div style={lockBadgeStyle}>LOCKED</div>}
      </div>
      <div style={metaRowStyle}>
        <div style={nameColStyle}>
          <div style={nameStyle}>{item.name}</div>
          <div style={idStyle}>{item.id.toUpperCase()}</div>
        </div>
        <div
          style={{
            ...rarityChipStyle,
            color: tone.fg,
            borderColor: tone.border,
            background: tone.bg,
          }}
        >
          {RARITY_LABEL[item.rarity]}
        </div>
      </div>
      {!isEmote && (
        <div style={actionRowStyle}>
          {equipped ? (
            <span style={equippedBadgeStyle}>EQUIPPED</span>
          ) : owned ? (
            <Button kind="primary" onClick={onEquip}>
              equip
            </Button>
          ) : (
            <span style={lockedNoteStyle}>find in lootbox</span>
          )}
        </div>
      )}
    </div>
  );
}

const descriptionFor = (cat: Category): string => {
  switch (cat) {
    case 'avatar':
      return 'Pixel sprites worn in the player banner during table play.';
    case 'cardBack':
      return 'Pattern on the back of every card in the deck and opponent hands.';
    case 'banner':
      return 'Chrome around the player avatar + name during table play.';
    case 'felt':
      return 'Table-felt background covering the play area.';
    case 'emote':
      return 'In-game sticker reactions. Wheel UI lands in a future update.';
  }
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
  color: 'var(--ochre)',
};

const topBarSpacer: CSSProperties = { flex: 1 };

const countStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  color: 'var(--fg2)',
  letterSpacing: 'var(--ls-mono)',
};

const tabRowStyle: CSSProperties = {
  display: 'flex',
  gap: 8,
  padding: '14px 18px 0',
  flexWrap: 'wrap',
};

const tabStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  padding: '8px 14px',
  border: '1px solid',
  borderRadius: 0,
  cursor: 'pointer',
  transition: 'background var(--d-fast)',
};

const dossierStyle: CSSProperties = {
  margin: '14px 18px 32px',
  padding: '24px 28px 32px',
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  border: '1px solid var(--ink-100)',
  boxShadow: 'var(--sh-paper-lg)',
};

const sectionDescStyle: CSSProperties = {
  fontFamily: 'var(--font-typewriter)',
  fontSize: 13,
  color: 'var(--ink-70)',
  paddingBottom: 14,
  marginBottom: 18,
  borderBottom: '1px solid var(--paper-70)',
};

const gridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: 18,
};

const itemCardStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  padding: 12,
  background: 'var(--paper-100)',
  border: '1px solid var(--paper-70)',
  transition: 'opacity var(--d-fast)',
};

const frameStyle: CSSProperties = {
  background: 'var(--bureau-100)',
  border: '1px solid',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
  margin: '0 auto',
  imageRendering: 'pixelated',
};

const lockBadgeStyle: CSSProperties = {
  position: 'absolute',
  bottom: 4,
  right: 4,
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--paper-100)',
  background: 'var(--ink-100)',
  padding: '2px 6px',
  textTransform: 'uppercase',
};

const metaRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 8,
};

const nameColStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
};

const nameStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 14,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
};

const idStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--ink-70)',
  textTransform: 'uppercase',
};

const rarityChipStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  padding: '2px 7px',
  border: '1px solid',
  whiteSpace: 'nowrap',
};

const actionRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  marginTop: 4,
};

const equippedBadgeStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--ochre-dark)',
  border: '1px solid var(--ochre)',
  padding: '4px 10px',
  background: 'rgba(200, 154, 58, 0.1)',
};

const lockedNoteStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--ink-70)',
  fontStyle: 'italic',
};
