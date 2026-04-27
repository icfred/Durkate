import type { CSSProperties } from 'react';

interface HudPromptProps {
  readonly text: string | null;
  readonly tone?: 'neutral' | 'warn';
}

export function HudPrompt({ text, tone = 'neutral' }: HudPromptProps) {
  const visible = Boolean(text);
  const style: CSSProperties = {
    position: 'absolute',
    bottom: 24,
    left: '50%',
    transform: 'translateX(-50%)',
    background: tone === 'warn' ? 'rgba(180, 60, 60, 0.9)' : 'rgba(40, 40, 60, 0.9)',
    color: '#f0f0f0',
    padding: '0.5rem 1rem',
    borderRadius: 6,
    fontSize: 14,
    pointerEvents: 'none',
    opacity: visible ? 1 : 0,
    transition: 'opacity 200ms ease-in-out',
    whiteSpace: 'nowrap',
    zIndex: 5,
  };
  return <div style={style}>{text ?? ' '}</div>;
}
