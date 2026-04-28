import type { CSSProperties, ReactNode } from 'react';
import type { PlayerId } from '@durak/shared';

export type BannerRole = 'attacker' | 'defender' | 'idle' | 'out';

interface PlayerBannerProps {
  readonly displayName: string;
  readonly cardCount: number;
  readonly role: BannerRole;
  readonly avatar?: string;
  /** bg_* sprite id (e.g. 'bg_common'). Layered behind the avatar inside the
   *  banner so the rarity tier reads visually in-game. */
  readonly background?: string;
  /** Optional overlay (e.g. animated sparkle effect) sitting on top of the
   *  avatar. Renders inside the avatar frame, above the figure. */
  readonly avatarOverlay?: ReactNode;
  /** Marks this banner as the local player. */
  readonly isYou?: boolean;
}

/**
 * Player tag: a 72×72 framed avatar (with rarity background behind), the
 * display name above and the card-count strip beside the avatar. The role
 * chip sits at the top-right of the avatar frame. No swallowtail / banner
 * sprite — the avatar+background pair is the visual anchor, with text and
 * cards laid out next to it.
 */
export function PlayerBanner({
  displayName,
  cardCount,
  role,
  avatar = '/sprites/av_peasant.png',
  background = 'bg_common',
  avatarOverlay,
  isYou,
}: PlayerBannerProps) {
  const roleStyle = ROLE_STYLES[role];
  const roleLabel = ROLE_LABEL[role];
  const dim: CSSProperties =
    role === 'out' ? { opacity: 0.42, filter: 'grayscale(0.6)' } : {};

  return (
    <div style={{ ...wrap, ...(isYou && youAccent), ...dim }}>
      <div
        style={{
          ...avFrameStyle,
          backgroundImage: `url('/sprites/${background}.png')`,
          borderColor: roleStyle.frameBorder,
        }}
      >
        <div style={avClipStyle}>
          <img className="sprite" src={avatar} alt="" style={avStyle} />
          {avatarOverlay && <div style={avOverlayStyle}>{avatarOverlay}</div>}
        </div>
        <div style={roleTagStyle(roleStyle)}>{roleLabel}</div>
      </div>
      <div style={metaCol}>
        <div style={nameRow}>
          <span style={nameStyle}>{displayName.toUpperCase()}</span>
          {isYou && <span style={youTagStyle}>YOU</span>}
        </div>
        <CardCountStrip count={cardCount} />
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
  readonly tag: CSSProperties;
  readonly frameBorder: string;
}

const ROLE_STYLES: Record<BannerRole, RoleStyle> = {
  attacker: {
    tag: {
      background: 'var(--stamp-red)',
      color: 'var(--paper-100)',
      borderColor: 'var(--stamp-red-dark)',
    },
    frameBorder: 'var(--stamp-red)',
  },
  defender: {
    tag: {
      background: 'var(--ochre)',
      color: 'var(--ink-100)',
      borderColor: 'var(--ochre-dark)',
    },
    frameBorder: 'var(--ochre)',
  },
  idle: {
    tag: {
      background: 'var(--bureau-80)',
      color: 'var(--fg2)',
      borderColor: 'var(--bureau-60)',
    },
    frameBorder: 'var(--ink-100)',
  },
  out: {
    tag: {
      background: 'var(--bureau-80)',
      color: 'var(--fg3)',
      borderColor: 'var(--bureau-60)',
    },
    frameBorder: 'var(--bureau-60)',
  },
};

const wrap: CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'flex-end',
  gap: 12,
  fontFamily: 'var(--font-mono)',
  width: 240,
};

const youAccent: CSSProperties = {
  filter: 'drop-shadow(0 0 0 #4a90e2)',
};

const avFrameStyle: CSSProperties = {
  position: 'relative',
  width: 72,
  height: 72,
  border: '2px solid',
  backgroundSize: '100% 100%',
  backgroundRepeat: 'no-repeat',
  imageRendering: 'pixelated',
  boxShadow: '2px 2px 0 var(--ink-100)',
  flexShrink: 0,
};

const avClipStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  overflow: 'hidden',
};

const avStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  imageRendering: 'pixelated',
  display: 'block',
  position: 'relative',
  zIndex: 1,
  objectFit: 'contain',
  objectPosition: 'center bottom',
};

const avOverlayStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 2,
  imageRendering: 'pixelated',
};

const metaCol: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  minWidth: 0,
  paddingBottom: 4,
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
  fontSize: 15,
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
  height: 26,
  pointerEvents: 'none',
};

const miniCardStyle: CSSProperties = {
  width: 18,
  height: 24,
  background: 'var(--paper-100)',
  border: '1px solid var(--ink-100)',
  marginLeft: -10,
  flexShrink: 0,
  position: 'relative',
};

const miniCountStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-pixel)',
  fontSize: 13,
  marginLeft: -7,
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
  right: -6,
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  padding: '2px 7px',
  border: '1px solid',
  zIndex: 3,
  ...s.tag,
});

export type { PlayerId };
