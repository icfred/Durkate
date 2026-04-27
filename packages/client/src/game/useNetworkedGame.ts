import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  decodeServerMessage,
  encode,
  PROTOCOL_VERSION,
  type Card,
  type ClientMessage,
  type GameState,
  type Move,
  type Outcome,
  type PlayerId,
  type PlayerView,
} from '@durak/shared';

export type ConnectionStatus = 'connecting' | 'open' | 'closed' | 'error';

export interface ClockSnapshot {
  readonly activePlayerId: PlayerId;
  readonly budgetMs: number;
  readonly bankMs: number;
  readonly turnStartedAt: number;
}

export interface UseNetworkedGameOptions {
  readonly matchId: string;
  readonly localPlayerId: PlayerId;
  readonly displayName: string;
  readonly workerBaseUrl: string;
  readonly sessionToken?: string;
}

export interface PeerDisconnect {
  readonly playerId: PlayerId;
  readonly until: number;
}

export interface UseNetworkedGameResult {
  readonly view: PlayerView | null;
  readonly state: GameState | null;
  readonly outcome: Outcome;
  readonly isResolving: boolean;
  readonly clock: ClockSnapshot | null;
  readonly peerDisconnect: PeerDisconnect | null;
  readonly displayNames: Readonly<Record<PlayerId, string>>;
  readonly dispatch: (move: Move) => void;
  readonly connectionStatus: ConnectionStatus;
  readonly lastError: string | null;
}

const PLACEHOLDER_CARD: Card = { rank: '6', suit: 'spades' };

/**
 * Build a minimal GameState from a PlayerView. Used by client-side helpers
 * (computeHints, getLegalMoves) that need .length-only access to opponent
 * hands; their actual cards are unknown to us so we fill with placeholders.
 */
const synthesizeState = (view: PlayerView, localPlayerId: PlayerId): GameState => {
  const hands: Record<PlayerId, readonly Card[]> = {
    [localPlayerId]: view.hand,
  };
  for (const opp of view.opponents) {
    hands[opp.id] = new Array<Card>(opp.cardCount).fill(PLACEHOLDER_CARD);
  }
  const playerIds = [localPlayerId, ...view.opponents.map((o) => o.id)];
  return {
    seed: 0,
    playerIds,
    hands,
    talon: new Array<Card>(view.talonSize).fill(PLACEHOLDER_CARD),
    discard: new Array<Card>(view.discardSize).fill(PLACEHOLDER_CARD),
    trump: view.trump,
    trumpCard: view.trumpCard,
    table: view.table,
    attackerId: view.attackerId,
    defenderId: view.defenderId,
    outOrder: view.opponents.filter((o) => o.isOut).map((o) => o.id),
    passedPlayers: view.passedPlayers,
  };
};

const generateSessionToken = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

export const useNetworkedGame = ({
  matchId,
  localPlayerId,
  displayName,
  workerBaseUrl,
  sessionToken,
}: UseNetworkedGameOptions): UseNetworkedGameResult => {
  const [view, setView] = useState<PlayerView | null>(null);
  const [outcome, setOutcome] = useState<Outcome>({ ended: false });
  const [isResolving, setIsResolving] = useState(false);
  const [clock, setClock] = useState<ClockSnapshot | null>(null);
  const [peerDisconnect, setPeerDisconnect] = useState<PeerDisconnect | null>(null);
  const [displayNames, setDisplayNames] = useState<Readonly<Record<PlayerId, string>>>({});
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [lastError, setLastError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const tokenRef = useRef<string>(sessionToken ?? generateSessionToken());

  const dispatch = useCallback((move: Move) => {
    const ws = wsRef.current;
    if (ws?.readyState !== WebSocket.OPEN) return;
    const msg: ClientMessage = { type: 'move', move };
    ws.send(encode(msg));
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retryCount = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = (): void => {
      if (cancelled) return;
      const url = `${workerBaseUrl}/match/${matchId}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;
      setStatus('connecting');

      ws.addEventListener('open', () => {
        retryCount = 0;
        setStatus('open');
        const join: ClientMessage = {
          type: 'join',
          protocolVersion: PROTOCOL_VERSION,
          matchId,
          playerId: localPlayerId,
          sessionToken: tokenRef.current,
          displayName,
        };
        ws.send(encode(join));
      });

      ws.addEventListener('message', (event: MessageEvent) => {
        const raw = typeof event.data === 'string' ? event.data : '';
        const result = decodeServerMessage(raw);
        if (!result.ok) {
          console.warn('decode failed', result.reason);
          return;
        }
        const msg = result.value;
        switch (msg.type) {
          case 'state':
            setView(msg.view);
            setOutcome(msg.outcome);
            setIsResolving(msg.isResolving);
            setDisplayNames(msg.displayNames);
            break;
          case 'error':
            console.error('server error', msg.code, msg.message);
            setLastError(`${msg.code}: ${msg.message}`);
            break;
          case 'clock':
            setClock({
              activePlayerId: msg.activePlayerId,
              budgetMs: msg.budgetMs,
              bankMs: msg.bankMs,
              turnStartedAt: msg.turnStartedAt,
            });
            break;
          case 'peer-disconnected':
            if (msg.graceRemainingMs > 0) {
              setPeerDisconnect({
                playerId: msg.playerId,
                until: Date.now() + msg.graceRemainingMs,
              });
            } else {
              setPeerDisconnect(null);
            }
            break;
          case 'pong':
            break;
        }
      });

      ws.addEventListener('close', () => {
        if (cancelled) return;
        setStatus('closed');
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10_000);
        retryCount++;
        retryTimer = setTimeout(connect, delay);
      });
      ws.addEventListener('error', () => {
        if (cancelled) return;
        setStatus('error');
      });
    };

    connect();

    return () => {
      cancelled = true;
      if (retryTimer !== null) clearTimeout(retryTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [matchId, localPlayerId, displayName, workerBaseUrl]);

  const state = useMemo(
    () => (view ? synthesizeState(view, localPlayerId) : null),
    [view, localPlayerId],
  );

  return {
    view,
    state,
    outcome,
    isResolving,
    clock,
    peerDisconnect,
    displayNames,
    dispatch,
    connectionStatus: status,
    lastError,
  };
};
