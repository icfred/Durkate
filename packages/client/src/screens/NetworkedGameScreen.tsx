import type { CSSProperties } from 'react';
import type { PlayerId } from '@durak/shared';
import { useNetworkedGame } from '../game/useNetworkedGame';
import { GameTable } from './GameTable';
import { PeerDisconnectOverlay } from '../ui/PeerDisconnectOverlay';
import { theme } from '../theme';

const WORKER_BASE_URL = (import.meta.env.VITE_WORKER_BASE_URL ?? 'ws://localhost:8787').replace(
  /\/$/,
  '',
);

interface NetworkedGameScreenProps {
  readonly matchId: string;
  readonly localPlayerId: PlayerId;
  readonly onExit: () => void;
}

export function NetworkedGameScreen({ matchId, localPlayerId, onExit }: NetworkedGameScreenProps) {
  const game = useNetworkedGame({ matchId, localPlayerId, workerBaseUrl: WORKER_BASE_URL });

  if (!game.view || !game.state) {
    const message =
      game.connectionStatus === 'connecting'
        ? 'connecting…'
        : game.connectionStatus === 'open'
          ? `waiting for opponent · code: ${matchId}`
          : game.connectionStatus === 'closed'
            ? 'connection closed'
            : 'connection error';
    return (
      <div style={waitingStyle}>
        <div style={panelStyle}>
          <div style={codeStyle}>{matchId}</div>
          <div style={{ marginTop: 12, color: '#aaa' }}>{message}</div>
          {game.lastError && (
            <div style={{ marginTop: 12, color: '#e5484d', fontSize: 13 }}>{game.lastError}</div>
          )}
          <button type="button" onClick={onExit} style={btnStyle}>
            back to menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <GameTable
        state={game.state}
        view={game.view}
        outcome={game.outcome}
        isResolving={game.isResolving}
        localPlayerId={localPlayerId}
        dispatch={game.dispatch}
        clock={game.clock}
        onAction={onExit}
        actionLabel="back to menu"
      />
      <PeerDisconnectOverlay peerDisconnect={game.peerDisconnect} />
    </>
  );
}

const waitingStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: '#0e0e14',
  color: '#ddd',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'system-ui, sans-serif',
};

const panelStyle: CSSProperties = {
  background: '#16161e',
  border: '1px solid #303040',
  borderRadius: 8,
  padding: '2rem 2.5rem',
  textAlign: 'center',
  minWidth: 320,
};

const codeStyle: CSSProperties = {
  fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
  fontSize: 36,
  letterSpacing: 6,
  color: theme.color.accentYou.toString(16).padStart(6, '0').replace(/^/, '#'),
};

const btnStyle: CSSProperties = {
  marginTop: 20,
  padding: '0.5rem 1.2rem',
  background: '#2a2a40',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 13,
};
