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
        <div style={{ fontSize: 18, marginBottom: 8 }}>opponent disconnected</div>
        <div style={{ color: '#aaa', fontSize: 14 }}>
          forfeit in {remainingSec.toString()}s if they don't return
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
  background: 'rgba(180, 60, 60, 0.92)',
  color: '#f5f5f5',
  padding: '0.7rem 1.4rem',
  borderRadius: 6,
  textAlign: 'center',
  fontFamily: 'system-ui, sans-serif',
};
