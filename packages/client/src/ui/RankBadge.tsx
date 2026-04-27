import type { CSSProperties } from 'react';
import { levelFromXp, rankFromLevel } from '@durak/shared';

interface RankBadgeProps {
  readonly coins: number;
  readonly xp: number;
  readonly size?: 'small' | 'medium';
}

export function RankBadge({ coins, xp, size = 'medium' }: RankBadgeProps) {
  const level = levelFromXp(xp);
  const rank = rankFromLevel(level);
  const isSmall = size === 'small';

  return (
    <div style={isSmall ? wrapSmall : wrap}>
      <div style={isSmall ? titleSmall : title}>{rank.title}</div>
      <div style={row}>
        <span style={isSmall ? coinsSmall : coinsStyle}>
          <span style={coinIcon}>₽</span>
          {coins.toLocaleString()}
        </span>
        <span style={dotStyle} />
        <span style={isSmall ? xpSmall : xpStyle}>
          LVL {level} · {xp.toLocaleString()} XP
        </span>
      </div>
    </div>
  );
}

const wrap: CSSProperties = {
  background: 'var(--bg-paper)',
  color: 'var(--fg-on-paper-1)',
  padding: '8px 14px 10px',
  border: '1px solid var(--ink-100)',
  boxShadow: 'var(--sh-paper)',
  display: 'inline-flex',
  flexDirection: 'column',
  gap: 4,
  minWidth: 200,
};

const wrapSmall: CSSProperties = {
  ...wrap,
  padding: '4px 10px 6px',
  minWidth: 140,
};

const title: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--ink-90)',
  lineHeight: 1,
};

const titleSmall: CSSProperties = {
  ...title,
  fontSize: 10,
};

const row: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  gap: 8,
};

const coinsStyle: CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  fontSize: 16,
  color: 'var(--ochre-dark)',
  display: 'inline-flex',
  alignItems: 'baseline',
  gap: 4,
};

const coinsSmall: CSSProperties = {
  ...coinsStyle,
  fontSize: 12,
};

const coinIcon: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  color: 'var(--ochre)',
};

const xpStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--ink-70)',
};

const xpSmall: CSSProperties = {
  ...xpStyle,
  fontSize: 9,
};

const dotStyle: CSSProperties = {
  width: 3,
  height: 3,
  borderRadius: 'var(--r-pill)',
  background: 'var(--ink-60)',
  alignSelf: 'center',
};
