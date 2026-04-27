import type { CSSProperties, ReactNode } from 'react';

interface KbdProps {
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}

export function Kbd({ children, style }: KbdProps) {
  return <span style={{ ...base, ...style }}>{children}</span>;
}

const base: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  color: 'var(--fg1)',
  background: 'var(--bureau-100)',
  border: '1px solid var(--bureau-50)',
  borderBottomWidth: 2,
  borderRadius: 'var(--r-2)',
  padding: '2px 6px',
  minWidth: 14,
  textTransform: 'uppercase',
};
