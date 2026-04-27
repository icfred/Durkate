import { forwardRef, type CSSProperties, type InputHTMLAttributes } from 'react';

type Variant = 'paper' | 'bureau';
type Size = 'normal' | 'code';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  readonly variant?: Variant;
  readonly size?: Size;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { variant = 'paper', size = 'normal', style, ...rest },
  ref,
) {
  const v = variants[variant];
  const s = sizes[size];
  return <input ref={ref} {...rest} style={{ ...base, ...v, ...s, ...style }} />;
});

const base: CSSProperties = {
  fontFamily: 'var(--font-typewriter)',
  fontSize: 16,
  padding: '10px 14px',
  border: '1px solid',
  borderRadius: 'var(--r-2)',
  outline: 'none',
  width: '100%',
  letterSpacing: 'var(--ls-body)',
};

const variants: Record<Variant, CSSProperties> = {
  paper: {
    background: 'var(--paper-100)',
    color: 'var(--ink-100)',
    borderColor: 'var(--ink-100)',
    boxShadow: 'inset 1px 1px 0 var(--paper-80)',
  },
  bureau: {
    background: 'var(--bureau-90)',
    color: 'var(--fg1)',
    borderColor: 'var(--bureau-50)',
  },
};

const sizes: Record<Size, CSSProperties> = {
  normal: {},
  code: {
    fontFamily: 'var(--font-mono)',
    letterSpacing: '0.4em',
    textTransform: 'uppercase',
    fontSize: 18,
    textAlign: 'center',
  },
};
