import type { CSSProperties, ReactNode } from 'react';

export type MenuTileTone = 'red' | 'ochre' | 'teal' | 'paper' | 'bureau';

interface MenuTileProps {
  readonly tone: MenuTileTone;
  /** 2–3 chars rendered as a stamp on the left side of the row. */
  readonly badge: string;
  readonly title: string;
  readonly subtitle: ReactNode;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly autoFocus?: boolean;
  readonly trailing?: ReactNode;
}

/**
 * Wide horizontal hub-menu row. Buttons, so they're keyboard-focusable +
 * clickable for free. Tone colors the left stamp; the row body stays paper.
 */
export function MenuTile({
  tone,
  badge,
  title,
  subtitle,
  onClick,
  disabled = false,
  autoFocus,
  trailing,
}: MenuTileProps) {
  const t = TONES[tone];
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      style={{ ...row, ...(disabled ? disabledRow : {}) }}
    >
      <div
        style={{
          ...badgeStyle,
          background: t.badgeBg,
          color: t.badgeFg,
          borderRightColor: 'var(--ink-100)',
        }}
      >
        {badge}
      </div>
      <div style={textCol}>
        <div style={titleStyle}>{title}</div>
        <div style={subtitleStyle}>{subtitle}</div>
      </div>
      {trailing && <div style={trailingStyle}>{trailing}</div>}
    </button>
  );
}

const TONES: Record<MenuTileTone, { badgeBg: string; badgeFg: string }> = {
  red: { badgeBg: 'var(--stamp-red)', badgeFg: 'var(--paper-100)' },
  ochre: { badgeBg: 'var(--ochre)', badgeFg: 'var(--ink-100)' },
  teal: { badgeBg: 'var(--teal)', badgeFg: 'var(--paper-100)' },
  paper: { badgeBg: 'var(--paper-80)', badgeFg: 'var(--ink-100)' },
  bureau: { badgeBg: 'var(--bureau-70)', badgeFg: 'var(--paper-90)' },
};

const row: CSSProperties = {
  display: 'flex',
  alignItems: 'stretch',
  width: '100%',
  minHeight: 88,
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  border: '1px solid var(--ink-100)',
  borderRadius: 0,
  boxShadow: 'var(--sh-paper)',
  cursor: 'pointer',
  padding: 0,
  textAlign: 'left',
  fontFamily: 'var(--font-typewriter)',
  transition:
    'transform var(--d-fast), box-shadow var(--d-fast), background var(--d-fast)',
};

const disabledRow: CSSProperties = {
  cursor: 'not-allowed',
  opacity: 0.55,
  boxShadow: 'none',
};

const badgeStyle: CSSProperties = {
  flex: '0 0 auto',
  width: 88,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 28,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  borderRight: '1px solid',
};

const textCol: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 4,
  padding: '14px 20px',
  minWidth: 0,
};

const titleStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 24,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
  lineHeight: 1,
};

const subtitleStyle: CSSProperties = {
  fontFamily: 'var(--font-typewriter)',
  fontSize: 13,
  color: 'var(--ink-70)',
  lineHeight: 'var(--lh-body)',
};

const trailingStyle: CSSProperties = {
  flex: '0 0 auto',
  display: 'flex',
  alignItems: 'center',
  paddingRight: 18,
  color: 'var(--ink-70)',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
};
