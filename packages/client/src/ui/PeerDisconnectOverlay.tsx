import { useEffect, useState, type CSSProperties } from 'react';
import type { PeerDisconnect } from '../game/useNetworkedGame';

interface PeerDisconnectOverlayProps {
  readonly peerDisconnect: PeerDisconnect | null;
}

export function PeerDisconnectOverlay({ peerDisconnect }: PeerDisconnectOverlayProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!peerDisconnect) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 250);
    return () => {
      window.clearInterval(id);
    };
  }, [peerDisconnect]);

  if (!peerDisconnect) return null;
  const remainingMs = Math.max(0, peerDisconnect.until - now);
  const remainingSec = Math.ceil(remainingMs / 1000);

  return (
    <div style={overlayStyle}>
      <div style={panelStyle}>
        <div style={headlineStyle}>opponent off-line</div>
        <div style={countdownStyle}>
          forfeit in <span style={countNum}>{remainingSec.toString()}s</span>
        </div>
      </div>
    </div>
  );
}

const overlayStyle: CSSProperties = {
  position: 'absolute',
  top: 80,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 5,
  pointerEvents: 'none',
};

const panelStyle: CSSProperties = {
  background: 'var(--stamp-red)',
  color: 'var(--paper-100)',
  border: '1px solid var(--stamp-red-dark)',
  boxShadow: 'var(--sh-paper)',
  padding: '10px 18px',
  textAlign: 'center',
};

const headlineStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 14,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
};

const countdownStyle: CSSProperties = {
  marginTop: 4,
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--paper-80)',
};

const countNum: CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  fontSize: 14,
  letterSpacing: 0,
  color: 'var(--paper-100)',
  marginLeft: 4,
};
