import type { CSSProperties } from 'react';
import { useAuth } from '../auth/useAuth';
import { useUserProfile } from '../auth/useUserProfile';
import { useNetworkedGame } from '../game/useNetworkedGame';
import { GameTable } from './GameTable';
import { PeerDisconnectOverlay } from '../ui/PeerDisconnectOverlay';
import { Button, Dossier } from '../ui/ds';

const WORKER_BASE_URL = (import.meta.env.VITE_WORKER_BASE_URL ?? 'ws://localhost:8787').replace(
  /\/$/,
  '',
);

interface NetworkedGameScreenProps {
  readonly matchId: string;
  readonly onExit: () => void;
}

export function NetworkedGameScreen({ matchId, onExit }: NetworkedGameScreenProps) {
  const auth = useAuth();
  const { profile } = useUserProfile();

  if (!auth.user || !profile) {
    return (
      <div style={waitingStyle}>
        <Dossier title="Preparing Match" id="MATCH PENDING" style={panelStyle}>
          <div style={statusLineStyle}>fetching credentials…</div>
          <div style={actionRow}>
            <Button kind="ghost" onClick={onExit}>
              back to menu
            </Button>
          </div>
        </Dossier>
      </div>
    );
  }

  return (
    <NetworkedGameInner
      matchId={matchId}
      localPlayerId={auth.user.uid}
      displayName={profile.displayName}
      onExit={onExit}
    />
  );
}

interface NetworkedGameInnerProps {
  readonly matchId: string;
  readonly localPlayerId: string;
  readonly displayName: string;
  readonly onExit: () => void;
}

function NetworkedGameInner({
  matchId,
  localPlayerId,
  displayName,
  onExit,
}: NetworkedGameInnerProps) {
  const game = useNetworkedGame({
    matchId,
    localPlayerId,
    displayName,
    workerBaseUrl: WORKER_BASE_URL,
  });

  if (!game.view || !game.state) {
    const message =
      game.connectionStatus === 'connecting'
        ? 'establishing channel…'
        : game.connectionStatus === 'open'
          ? 'awaiting opponent — share code below'
          : game.connectionStatus === 'closed'
            ? 'connection closed'
            : 'connection error';
    return (
      <div style={waitingStyle}>
        <Dossier title="Match Lobby" id={`SESSION ${matchId}`} style={panelStyle}>
          <div style={codeLabelStyle}>match code</div>
          <div style={codeStyle}>{matchId}</div>
          <div style={statusLineStyle}>{message}</div>
          {game.lastError && <div style={errorStyle}>{game.lastError}</div>}
          <div style={actionRow}>
            <Button kind="ghost" onClick={onExit}>
              back to menu
            </Button>
          </div>
        </Dossier>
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
        displayNames={game.displayNames}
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
  background: 'var(--bg)',
  color: 'var(--fg1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-typewriter)',
  padding: 24,
};

const panelStyle: CSSProperties = {
  minWidth: 360,
  textAlign: 'center',
};

const codeLabelStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--ink-70)',
  marginBottom: 4,
};

const codeStyle: CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  fontSize: 40,
  letterSpacing: '0.2em',
  color: 'var(--stamp-red)',
  lineHeight: 1,
  marginBottom: 16,
};

const statusLineStyle: CSSProperties = {
  fontFamily: 'var(--font-typewriter)',
  fontSize: 14,
  color: 'var(--ink-70)',
};

const errorStyle: CSSProperties = {
  marginTop: 12,
  fontFamily: 'var(--font-typewriter)',
  color: 'var(--stamp-red-ink)',
  fontSize: 13,
  padding: '8px 12px',
  background: 'var(--paper-100)',
  border: '1px solid var(--stamp-red)',
  borderLeft: '3px solid var(--stamp-red)',
  textAlign: 'left',
};

const actionRow: CSSProperties = {
  marginTop: 18,
  display: 'flex',
  justifyContent: 'center',
};
