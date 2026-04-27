/* global React */
const { useState, useEffect } = React;

// ---------- BUTTON ----------
function Button({ kind = 'primary', children, onClick, disabled, style, hotkey }) {
  const base = {
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14,
    letterSpacing: '0.18em', textTransform: 'uppercase',
    padding: '10px 20px', borderRadius: 'var(--r-3)', cursor: disabled ? 'not-allowed' : 'pointer',
    border: '1px solid', display: 'inline-flex', alignItems: 'center', gap: 10,
    transition: 'background 80ms, transform 80ms, box-shadow 80ms',
    userSelect: 'none',
  };
  const variants = {
    primary:   { background: 'var(--stamp-red)', color: 'var(--paper-100)', borderColor: 'var(--stamp-red-dark)', boxShadow: 'var(--sh-paper)' },
    secondary: { background: 'var(--bureau-70)', color: 'var(--fg1)',       borderColor: 'var(--bureau-50)' },
    ghost:     { background: 'transparent',      color: 'var(--fg2)',       borderColor: 'var(--bureau-60)' },
    success:   { background: 'var(--approve-green)', color: 'var(--paper-100)', borderColor: 'var(--approve-green-dark)', boxShadow: 'var(--sh-paper)' },
    warning:   { background: 'var(--ochre)',     color: 'var(--ink-100)',   borderColor: 'var(--ochre-dark)', boxShadow: 'var(--sh-paper)' },
  };
  const dis = disabled ? { background: 'var(--bureau-80)', color: 'var(--fg4)', borderColor: 'var(--bureau-70)', boxShadow: 'none' } : {};
  return (
    <button onClick={disabled ? undefined : onClick}
            style={{ ...base, ...variants[kind], ...dis, ...style }}>
      <span>{children}</span>
      {hotkey && <Kbd>{hotkey}</Kbd>}
    </button>
  );
}

// ---------- KBD CHIP ----------
function Kbd({ children, style }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
      color: 'var(--fg1)', background: 'var(--bureau-100)',
      border: '1px solid var(--bureau-50)', borderBottomWidth: 2,
      borderRadius: 'var(--r-2)', padding: '2px 6px', minWidth: 14,
      textTransform: 'uppercase', ...style,
    }}>{children}</span>
  );
}

// ---------- STAMP ----------
function Stamp({ children, color = 'red', rotate = -5, size = 64 }) {
  const colorMap = { red: 'var(--stamp-red)', green: 'var(--approve-green)', ochre: 'var(--ochre-dark)' };
  return (
    <div style={{
      fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: size,
      letterSpacing: '0.18em', textTransform: 'uppercase',
      border: '4px solid', padding: '6px 18px', display: 'inline-block',
      color: colorMap[color], borderColor: colorMap[color],
      transform: `rotate(${rotate}deg)`,
    }}>{children}</div>
  );
}

// ---------- PILL ----------
function Pill({ tone = 'online', children }) {
  const map = {
    online:  { color: 'var(--approve-green-light)', border: 'var(--approve-green-dark)', dot: 'var(--approve-green)' },
    away:    { color: 'var(--ochre-light)',         border: 'var(--ochre-dark)',         dot: 'var(--ochre)' },
    offline: { color: 'var(--fg3)',                 border: 'var(--bureau-60)',          dot: 'var(--fg4)' },
    info:    { color: 'var(--teal-light)',          border: 'var(--teal-dark)',          dot: 'var(--teal)' },
  };
  const m = map[tone];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em',
      textTransform: 'uppercase', padding: '4px 10px', borderRadius: 'var(--r-pill)',
      border: `1px solid ${m.border}`, color: m.color, background: 'rgba(0,0,0,0.15)',
    }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: m.dot, display: 'inline-block' }} />
      {children}
    </span>
  );
}

// ---------- RANK BADGE ----------
function RankBadge({ rank = 5, kp = 1284 }) {
  const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][rank];
  const tone = rank >= 8 ? 'var(--stamp-red-light)' : rank >= 6 ? 'var(--ochre-light)' : rank >= 4 ? 'var(--teal-light)' : 'var(--fg3)';
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, letterSpacing: '0.18em',
      padding: '6px 12px', borderRadius: 'var(--r-2)',
      background: 'var(--bureau-80)', border: `1px solid ${tone}40`,
      color: tone,
    }}>
      <span>RANK</span>
      <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 22, letterSpacing: 0, lineHeight: 1 }}>{roman}</span>
      <span style={{ color: 'var(--fg3)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{kp} KP</span>
    </div>
  );
}

// ---------- PLAYING CARD ----------
function PlayingCard({ rank, suit, faceDown, kozyr, size = 'md', style, onClick, beaten }) {
  const sizes = { sm: { w: 50, h: 72, r: 14, p: 22 }, md: { w: 72, h: 102, r: 20, p: 38 }, lg: { w: 88, h: 124, r: 24, p: 48 } };
  const s = sizes[size];
  const isRed = suit === '♥' || suit === '♦';
  if (faceDown) {
    return (
      <div onClick={onClick} style={{
        width: s.w, height: s.h, borderRadius: 'var(--r-3)',
        background: 'linear-gradient(135deg, var(--stamp-red-dark) 0 50%, var(--stamp-red-ink) 50% 100%)',
        border: '1px solid var(--ink-100)', boxShadow: 'var(--sh-paper)',
        position: 'relative', cursor: onClick ? 'pointer' : 'default', ...style,
      }}>
        <div style={{ position: 'absolute', inset: 6, border: '2px solid var(--paper-90)', borderRadius: 2 }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--paper-90)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: s.r * 1.6 }}>D</div>
      </div>
    );
  }
  return (
    <div onClick={onClick} style={{
      width: s.w, height: s.h, background: beaten ? 'var(--paper-80)' : 'var(--paper-100)',
      border: '1px solid var(--ink-100)', borderRadius: 'var(--r-3)',
      boxShadow: kozyr ? '0 0 0 2px var(--ochre), var(--sh-paper)' : 'var(--sh-paper)',
      position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      padding: '4px 6px', fontFamily: 'var(--font-display)', fontWeight: 700,
      color: isRed ? 'var(--suit-red)' : 'var(--suit-black)',
      cursor: onClick ? 'pointer' : 'default',
      opacity: beaten ? 0.55 : 1,
      ...style,
    }}>
      <div style={{ fontSize: s.r, lineHeight: 1 }}>{rank}<div style={{ fontSize: s.r * 0.55, fontFamily: 'var(--font-suit)' }}>{suit}</div></div>
      <div style={{ fontSize: s.p, textAlign: 'center', alignSelf: 'center', fontFamily: 'var(--font-suit)' }}>{suit}</div>
      <div style={{ fontSize: s.r, transform: 'rotate(180deg)', textAlign: 'right', lineHeight: 1 }}>
        {rank}<div style={{ fontSize: s.r * 0.55, fontFamily: 'var(--font-suit)' }}>{suit}</div>
      </div>
    </div>
  );
}

// ---------- TOP BAR ----------
function TopBar({ handle = 'PETROV_84', rank = 5, kp = 1284, status = 'online' }) {
  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, height: 40,
      background: 'var(--bureau-100)', borderBottom: '1px solid var(--bureau-60)',
      display: 'flex', alignItems: 'center', padding: '0 18px', gap: 18,
      fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase',
      color: 'var(--fg2)', zIndex: 10,
    }}>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--stamp-red)', letterSpacing: '0.18em' }}>DURAK</span>
      <span style={{ flex: 1 }} />
      <Pill tone={status}>{status === 'online' ? 'CONNECTED · 38 MS' : status.toUpperCase()}</Pill>
      <RankBadge rank={rank} kp={kp} />
      <span style={{ color: 'var(--fg1)' }}>{handle}</span>
    </div>
  );
}

// ---------- BOTTOM KEY HINTS ----------
function BottomKeyHints({ hints }) {
  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: 36,
      background: 'var(--bureau-100)', borderTop: '1px solid var(--bureau-60)',
      display: 'flex', alignItems: 'center', padding: '0 18px', gap: 24,
      fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase',
      color: 'var(--fg3)', zIndex: 10,
    }}>
      {hints.map((h, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Kbd style={{ fontSize: 10 }}>{h.k}</Kbd>{h.label}
        </span>
      ))}
    </div>
  );
}

// ---------- DOSSIER PANEL ----------
function Dossier({ title, id, children, style }) {
  return (
    <div style={{
      background: 'var(--paper-90)', color: 'var(--ink-90)',
      border: '1px solid var(--ink-100)', boxShadow: 'var(--sh-paper-lg)',
      padding: '18px 22px', borderRadius: 'var(--r-2)',
      fontFamily: 'var(--font-typewriter)', position: 'relative',
      ...style,
    }}>
      {(title || id) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
          borderBottom: '1px solid var(--paper-70)', paddingBottom: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, letterSpacing: '0.18em', textTransform: 'uppercase' }}>{title}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-70)', letterSpacing: '0.06em' }}>{id}</span>
        </div>
      )}
      {children}
    </div>
  );
}

// ---------- DARK PANEL ----------
function Panel({ title, children, style }) {
  return (
    <div style={{
      background: 'var(--bureau-80)', color: 'var(--fg1)',
      border: '1px solid var(--bureau-60)', boxShadow: 'var(--sh-panel)',
      padding: 18, borderRadius: 'var(--r-2)', position: 'relative',
      ...style,
    }}>
      {title && (
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14,
          letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--fg2)',
          borderBottom: '1px solid var(--bureau-60)', paddingBottom: 8, marginBottom: 12 }}>
          {title}
        </div>
      )}
      {children}
    </div>
  );
}

Object.assign(window, { Button, Kbd, Stamp, Pill, RankBadge, PlayingCard, TopBar, BottomKeyHints, Dossier, Panel });
