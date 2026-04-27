import type { CSSProperties } from 'react';
import type { PlayerId } from '@durak/shared';

export type BannerRole = 'attacker' | 'defender' | 'idle' | 'out';

interface PlayerBannerProps {
  readonly displayName: string;
  readonly cardCount: number;
  readonly role: BannerRole;
  readonly avatar?: string;
  /** bn_* sprite id (e.g. 'bn_paper'). When set, the sprite is used as the
   *  banner backdrop and the clip-path / role tint are dropped. */
  readonly frame?: string;
  /** Marks this banner as the local player. */
  readonly isYou?: boolean;
}

/**
 * Bureau pennant banner per the table-hifi mockup. HTML overlay (sits above
 * the Pixi canvas), pixelated avatar sprite, swallowtail clip-path. The card
 * count is rendered as a row of mini cards with the count baked into the
 * rightmost one — turns warning gold below 3 cards, alarm red below 1.
 */
export function PlayerBanner({
  displayName,
  cardCount,
  role,
  avatar = '/sprites/av_kosmonavt.png',
  frame,
  isYou,
}: PlayerBannerProps) {
  const roleStyle = ROLE_STYLES[role];
  const roleLabel = ROLE_LABEL[role];

  // With a sprite frame the banner backdrop comes from the PNG; we drop the
  // CSS clip-path + role-tint and just lay content over it.
  const bannerInner: CSSProperties = frame
    ? {
        ...banner,
        ...spriteBanner,
        backgroundImage: `url('/sprites/${frame}.png')`,
        ...(role === 'out' && outBanner),
      }
    : { ...banner, ...roleStyle.banner, ...(role === 'out' && outBanner) };

  return (
    <div style={{ ...wrap, ...(isYou && youAccent) }}>
      <div style={roleTagStyle(roleStyle)}>{roleLabel}</div>
      <div style={bannerInner}>
        <img className="sprite" src={avatar} alt="" style={avStyle} />
        <div style={metaCol}>
          <div style={nameRow}>
            <span style={nameStyle}>{displayName.toUpperCase()}</span>
            {isYou && <span style={youTagStyle}>YOU</span>}
          </div>
          <CardCountStrip count={cardCount} />
        </div>
      </div>
    </div>
  );
}

function CardCountStrip({ count }: { readonly count: number }) {
  const visible = Math.min(4, Math.max(0, count - 1));
  const tone: 'normal' | 'low' | 'critical' =
    count === 0 ? 'normal' : count <= 1 ? 'critical' : count <= 3 ? 'low' : 'normal';
  const lastTone = TONE_STYLES[tone];

  return (
    <div style={stripStyle}>
      {Array.from({ length: visible }).map((_, i) => (
        <div key={i} style={miniCardStyle} />
      ))}
      <div style={{ ...miniCardStyle, ...lastTone, ...miniCountStyle }}>{count}</div>
    </div>
  );
}

const ROLE_LABEL: Record<BannerRole, string> = {
  attacker: 'ATK',
  defender: 'DEF',
  idle: '—',
  out: 'OUT',
};

interface RoleStyle {
  readonly banner: CSSProperties;
  readonly tag: CSSProperties;
}

const ROLE_STYLES: Record<BannerRole, RoleStyle> = {
  attacker: {
    banner: { background: '#3a1414', borderColor: 'var(--stamp-red)' },
    tag: {
      background: 'var(--stamp-red)',
      color: 'var(--paper-100)',
      borderColor: 'var(--stamp-red-dark)',
    },
  },
  defender: {
    banner: { background: '#3d3210', borderColor: 'var(--ochre)' },
    tag: {
      background: 'var(--ochre)',
      color: 'var(--ink-100)',
      borderColor: 'var(--ochre-dark)',
    },
  },
  idle: {
    banner: { background: 'var(--bureau-80)', borderColor: 'var(--bureau-60)' },
    tag: {
      background: 'var(--bureau-80)',
      color: 'var(--fg2)',
      borderColor: 'var(--bureau-60)',
    },
  },
  out: {
    banner: { background: 'var(--bureau-80)', borderColor: 'var(--bureau-60)' },
    tag: {
      background: 'var(--bureau-80)',
      color: 'var(--fg3)',
      borderColor: 'var(--bureau-60)',
    },
  },
};

const wrap: CSSProperties = {
  position: 'relative',
  fontFamily: 'var(--font-mono)',
  width: 240,
};

const youAccent: CSSProperties = {
  filter: 'drop-shadow(0 0 0 #4a90e2)',
};

const banner: CSSProperties = {
  position: 'relative',
  display: 'grid',
  gridTemplateColumns: '46px 1fr',
  gap: 10,
  alignItems: 'center',
  padding: '6px 24px 6px 18px',
  border: '1px solid',
  // Swallowtail right edge.
  clipPath:
    'polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 8px 50%)',
};

// Used when a `bn_*` sprite is the backdrop — drop the clip-path/border
// (sprite has its own shape and chrome) and lock the size to the sprite's
// native 4:1 aspect.
const spriteBanner: CSSProperties = {
  border: 'none',
  clipPath: 'none',
  background: 'transparent',
  backgroundSize: '100% 100%',
  backgroundRepeat: 'no-repeat',
  imageRendering: 'pixelated',
  padding: '8px 28px 8px 22px',
};

const outBanner: CSSProperties = {
  opacity: 0.42,
  filter: 'grayscale(0.6)',
};

const avStyle: CSSProperties = {
  width: 46,
  height: 46,
  background: 'var(--bureau-100)',
  border: '1px solid var(--bureau-50)',
  imageRendering: 'pixelated',
  display: 'block',
};

const metaCol: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  minWidth: 0,
};

const nameRow: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  gap: 6,
  minWidth: 0,
};

const nameStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 13,
  letterSpacing: '0.12em',
  color: 'var(--fg1)',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

const youTagStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  letterSpacing: 'var(--ls-mono)',
  color: '#4a90e2',
};

const stripStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-end',
  height: 24,
  pointerEvents: 'none',
};

const miniCardStyle: CSSProperties = {
  width: 16,
  height: 22,
  background: 'var(--paper-100)',
  border: '1px solid var(--ink-100)',
  marginLeft: -9,
  flexShrink: 0,
  position: 'relative',
};

const miniCountStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-pixel)',
  fontSize: 12,
  marginLeft: -6,
};

const TONE_STYLES: Record<'normal' | 'low' | 'critical', CSSProperties> = {
  normal: {
    background: 'var(--bureau-100)',
    color: 'var(--fg1)',
    borderColor: 'var(--bureau-50)',
  },
  low: {
    background: 'var(--bureau-100)',
    color: 'var(--ochre)',
    borderColor: 'var(--ochre)',
  },
  critical: {
    background: 'var(--stamp-red)',
    color: 'var(--paper-100)',
    borderColor: 'var(--stamp-red-dark)',
  },
};

const roleTagStyle = (s: RoleStyle): CSSProperties => ({
  position: 'absolute',
  top: -8,
  right: 22,
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  padding: '2px 7px',
  border: '1px solid',
  zIndex: 1,
  ...s.tag,
});

export type { PlayerId };
