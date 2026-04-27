import type { CSSProperties, ReactNode } from 'react';

interface PanelProps {
  readonly title?: string;
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}

/**
 * Bureau-dark panel — for menus, lobby lists, in-game HUD chrome.
 * Inset shadow + 1px border. Title rendered in display caps.
 */
export function Panel({ title, children, style }: PanelProps) {
  return (
    <div style={{ ...wrap, ...style }}>
      {title && <div style={titleStyle}>{title}</div>}
      {children}
    </div>
  );
}

const wrap: CSSProperties = {
  background: 'var(--bureau-80)',
  color: 'var(--fg1)',
  border: '1px solid var(--bureau-60)',
  boxShadow: 'var(--sh-panel)',
  padding: 18,
  borderRadius: 'var(--r-2)',
  position: 'relative',
};

const titleStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 14,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--fg2)',
  borderBottom: '1px solid var(--bureau-60)',
  paddingBottom: 8,
  marginBottom: 12,
};
