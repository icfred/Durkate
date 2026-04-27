import type { CSSProperties, ReactNode } from 'react';

interface DossierProps {
  readonly title?: string;
  readonly id?: string;
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}

/**
 * Paper-textured panel — used for screens that read like a document
 * (auth flow, dossiers, end screens). Hard ink shadow, sharp corners.
 */
export function Dossier({ title, id, children, style }: DossierProps) {
  return (
    <div style={{ ...wrap, ...style }}>
      {(title ?? id) && (
        <div style={header}>
          {title && <span style={titleStyle}>{title}</span>}
          {id && <span style={idStyle}>{id}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

const wrap: CSSProperties = {
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  border: '1px solid var(--ink-100)',
  boxShadow: 'var(--sh-paper-lg)',
  padding: '22px 26px',
  borderRadius: 'var(--r-2)',
  fontFamily: 'var(--font-typewriter)',
  position: 'relative',
};

const header: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  borderBottom: '1px solid var(--paper-70)',
  paddingBottom: 10,
  marginBottom: 14,
  gap: 12,
};

const titleStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 22,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
};

const idStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  color: 'var(--ink-70)',
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
};
