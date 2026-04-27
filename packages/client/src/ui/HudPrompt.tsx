import type { CSSProperties } from 'react';

interface HudPromptProps {
  readonly text: string | null;
  readonly tone?: 'neutral' | 'warn';
}

export function HudPrompt({ text, tone = 'neutral' }: HudPromptProps) {
  const visible = Boolean(text);
  const variant = tone === 'warn' ? warnStyle : neutralStyle;
  return (
    <div
      style={{
        ...wrap,
        ...variant,
        opacity: visible ? 1 : 0,
      }}
    >
      {text ?? ' '}
    </div>
  );
}

const wrap: CSSProperties = {
  position: 'absolute',
  bottom: 24,
  left: '50%',
  transform: 'translateX(-50%)',
  padding: '6px 14px',
  borderRadius: 'var(--r-2)',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  zIndex: 5,
  transition: 'opacity var(--d-base) var(--ease-snap)',
  boxShadow: 'var(--sh-paper)',
  border: '1px solid',
};

const neutralStyle: CSSProperties = {
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  borderColor: 'var(--ink-100)',
};

const warnStyle: CSSProperties = {
  background: 'var(--stamp-red)',
  color: 'var(--paper-100)',
  borderColor: 'var(--stamp-red-dark)',
};
