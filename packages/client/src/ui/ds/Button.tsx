import type { CSSProperties, ReactNode } from 'react';
import { Kbd } from './Kbd';

export type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'success' | 'warning';

interface ButtonProps {
  readonly kind?: ButtonKind;
  readonly children: ReactNode;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly hotkey?: string;
  readonly type?: 'button' | 'submit';
  readonly style?: CSSProperties;
  readonly fullWidth?: boolean;
  readonly autoFocus?: boolean;
}

export function Button({
  kind = 'primary',
  children,
  onClick,
  disabled = false,
  hotkey,
  type = 'button',
  style,
  fullWidth,
  autoFocus,
}: ButtonProps) {
  const variantStyle = disabled ? disabledStyle : variants[kind];
  return (
    <button
      type={type}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      style={{
        ...base,
        ...variantStyle,
        ...(fullWidth && { width: '100%', justifyContent: 'center' }),
        ...style,
      }}
    >
      <span>{children}</span>
      {hotkey && <Kbd>{hotkey}</Kbd>}
    </button>
  );
}

const base: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 14,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  padding: '10px 20px',
  borderRadius: 'var(--r-3)',
  cursor: 'pointer',
  border: '1px solid',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  transition: 'background var(--d-fast), transform var(--d-fast), box-shadow var(--d-fast)',
  userSelect: 'none',
  whiteSpace: 'nowrap',
};

const variants: Record<ButtonKind, CSSProperties> = {
  primary: {
    background: 'var(--stamp-red)',
    color: 'var(--paper-100)',
    borderColor: 'var(--stamp-red-dark)',
    boxShadow: 'var(--sh-paper)',
  },
  secondary: {
    background: 'var(--bureau-70)',
    color: 'var(--fg1)',
    borderColor: 'var(--bureau-50)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--fg2)',
    borderColor: 'var(--bureau-60)',
  },
  success: {
    background: 'var(--approve-green)',
    color: 'var(--paper-100)',
    borderColor: 'var(--approve-green-dark)',
    boxShadow: 'var(--sh-paper)',
  },
  warning: {
    background: 'var(--ochre)',
    color: 'var(--ink-100)',
    borderColor: 'var(--ochre-dark)',
    boxShadow: 'var(--sh-paper)',
  },
};

const disabledStyle: CSSProperties = {
  background: 'var(--bureau-80)',
  color: 'var(--fg4)',
  borderColor: 'var(--bureau-70)',
  boxShadow: 'none',
  cursor: 'not-allowed',
};
