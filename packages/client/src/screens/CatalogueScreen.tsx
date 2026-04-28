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
import { useSfx } from '../audio/useSfx';
import './CatalogueScreen.css';

interface CatalogueScreenProps {
  readonly onExit: () => void;
}

const CATEGORY_LABEL: Record<Category, string> = {
  avatar: 'Avatars',
  background: 'Backgrounds',
  cardBack: 'Card Backs',
  cardFace: 'Card Fronts',
  felt: 'Table Felts',
  emote: 'Emotes',
};

const CATEGORY_TABS: readonly Category[] = [
  'avatar',
  'background',
  'cardBack',
  'cardFace',
  'felt',
  'emote',
];

const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
};

const FRAME_DIMS: Record<Category, { w: number; h: number }> = {
  avatar: { w: 96, h: 96 },
  background: { w: 96, h: 96 },
  cardBack: { w: 96, h: 134 },
  cardFace: { w: 96, h: 134 },
  felt: { w: 200, h: 120 },
  emote: { w: 96, h: 96 },
};

type CardState = 'available' | 'equipped' | 'locked';

export function CatalogueScreen({ onExit }: CatalogueScreenProps) {
  const { profile, equipCosmetic } = useUserProfile();
  const { owned } = useInventory();
  const sfx = useSfx();
  const [activeTab, setActiveTab] = useState<Category>('avatar');

  const items = useMemo(() => CATALOGUE.filter((c) => c.category === activeTab), [activeTab]);

  const equipped = profile?.equippedCosmetics;

  const equippedForCategory = (cat: Category): string | undefined => {
    if (!equipped) return undefined;
    if (cat === 'emote') return undefined;
    return equipped[cat];
  };

  const ownedCount = useMemo(() => CATALOGUE.filter((c) => owned.has(c.id)).length, [owned]);

  const onActivate = (item: Cosmetic, state: CardState) => {
    if (state !== 'available') return;
    if (item.category === 'emote') return;
    sfx('cosmetic-equip');
    void equipCosmetic(item.category, item.id);
  };

  useKeyboardNav({ onBack: onExit });

  const equippedInTab = equippedForCategory(activeTab);
  // Default focus per tab: equipped item if any, otherwise first item.
  const defaultFocusId = equippedInTab ?? items[0]?.id;

  return (
    <div style={pageStyle} className="menu-screen">
      <header style={topBarStyle}>
        <Button kind="ghost" onClick={onExit}>
          ← back
        </Button>
        <span style={brandStyle}>WARDROBE</span>
        <span style={topBarSpacer} />
        <span style={countStyle}>
          {ownedCount.toString()} / {CATALOGUE.length.toString()} owned
        </span>
      </header>

      <div style={tabRowStyle}>
        {CATEGORY_TABS.map((cat) => {
          const active = activeTab === cat;
          return (
            <button
              key={cat}
              type="button"
              className="ds-catalogue-tab"
              data-active={active}
              autoFocus={cat === 'avatar'}
              onClick={() => {
                if (cat === activeTab) return;
                sfx('ui-tab');
                setActiveTab(cat);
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
            const state: CardState = isEquipped ? 'equipped' : isOwned ? 'available' : 'locked';
            return (
              <CatalogueCard
                key={item.id}
                item={item}
                state={state}
                autoFocus={item.id === defaultFocusId}
                onActivate={() => {
                  onActivate(item, state);
                }}
              />
            );
          })}
        </div>
      </main>
      <div style={footerHintStyle}>↑↓←→ navigate · enter equip · esc back</div>
    </div>
  );
}

interface CardProps {
  readonly item: Cosmetic;
  readonly state: CardState;
  readonly autoFocus: boolean;
  readonly onActivate: () => void;
}

function CatalogueCard({ item, state, autoFocus, onActivate }: CardProps) {
  const dims = FRAME_DIMS[item.category];
  const isAvatar = item.category === 'avatar';
  // Avatars composite over a per-rarity bg sprite so the rarity tier reads
  // visually behind the figure. Other categories already carry their own art.
  const frameBg = isAvatar
    ? `url('/sprites/bg_${item.rarity}.png')`
    : 'var(--bureau-100)';

  return (
    <button
      type="button"
      className="ds-cosmetic-card"
      data-state={state}
      autoFocus={autoFocus}
      aria-disabled={state !== 'available'}
      onClick={onActivate}
    >
      <div
        className="ds-cosmetic-card__frame"
        style={{
          width: dims.w,
          height: dims.h,
          background: frameBg,
          backgroundSize: '100% 100%',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <img
          className="sprite ds-cosmetic-card__sprite"
          src={item.spritePath}
          alt={item.name}
          style={{ objectPosition: isAvatar ? 'center bottom' : 'center' }}
        />
        {state === 'locked' && <div className="ds-cosmetic-card__lock">LOCKED</div>}
      </div>
      <div className="ds-cosmetic-card__meta">
        <div className="ds-cosmetic-card__name-col">
          <div className="ds-cosmetic-card__name">{item.name}</div>
          <div className="ds-cosmetic-card__id">{item.id.toUpperCase()}</div>
        </div>
        <div className="ds-cosmetic-card__rarity" data-rarity={item.rarity}>
          {RARITY_LABEL[item.rarity]}
        </div>
      </div>
      <div className="ds-cosmetic-card__status">
        {state === 'equipped' && <span className="ds-cosmetic-card__equipped-badge">EQUIPPED</span>}
        {state === 'locked' && <span className="ds-cosmetic-card__hint">find in lootbox</span>}
        {state === 'available' && (
          <span className="ds-cosmetic-card__cta">enter to equip ▸</span>
        )}
      </div>
    </button>
  );
}

const descriptionFor = (cat: Category): string => {
  switch (cat) {
    case 'avatar':
      return 'Character portraits worn in the player banner during table play.';
    case 'background':
      return 'Rarity-tinted backdrop layered behind your avatar — mix any avatar with any background.';
    case 'cardBack':
      return 'Pattern on the back of every card in the deck and opponent hands.';
    case 'cardFace':
      return 'Base surface of card fronts. Rank and suit are rendered on top.';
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

const dossierStyle: CSSProperties = {
  margin: '14px 18px 18px',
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

const footerHintStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
  textAlign: 'center',
  padding: '0 18px 24px',
};
