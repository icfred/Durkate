import {
  applyMove,
  createGame,
  decodeClientMessage,
  encode,
  getLegalMoves,
  getOutcome,
  IllegalMoveError,
  isLegalMove,
  PROTOCOL_VERSION,
  viewFor,
  type ClientMessage,
  type GameState,
  type Move,
  type PlayerId,
  type ServerMessage,
} from '@durak/shared';

const MAX_PLAYERS = 6;
const MIN_PLAYERS_TO_START = 2;

// Standard preset (selectable in M5).
const STANDARD_BUDGET_MS = 15_000;
const STANDARD_BANK_INITIAL_MS = 60_000;

interface PlayerSlot {
  readonly ws: WebSocket;
  readonly playerId: PlayerId;
  readonly sessionToken: string;
}

interface MatchRoomEnv {
  readonly LOBBY_REGISTRY: DurableObjectNamespace;
}

const computeActivePlayer = (state: GameState): PlayerId => {
  if (state.table.length === 0) return state.attackerId;
  if (state.table.some((s) => !s.defense)) return state.defenderId;
  for (const pid of state.playerIds) {
    if (pid === state.defenderId) continue;
    if (state.outOrder.includes(pid)) continue;
    if (state.passedPlayers.includes(pid)) continue;
    return pid;
  }
  return state.attackerId;
};

const pickAutoAction = (moves: readonly Move[]): Move | null => {
  const take = moves.find((m) => m.type === 'take');
  if (take) return take;
  const pass = moves.find((m) => m.type === 'pass');
  if (pass) return pass;
  return moves[0] ?? null;
};

/**
 * One Durable Object instance per match (keyed by match code via `idFromName`).
 *
 * Reconnect handling lands in M3#5 — for now, a closed WebSocket frees its slot.
 */
export class MatchRoom {
  private gameState: GameState | null = null;
  private slots: PlayerSlot[] = [];
  private matchId: string | null = null;
  private listedAsOpen = false;

  // Shot clock state.
  private banks = new Map<PlayerId, number>();
  private turnStartedAt: number | null = null;
  private activeAtTurnStart: PlayerId | null = null;
  private deadlineTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly _state: DurableObjectState,
    private readonly env: MatchRoomEnv,
  ) {}

  fetch(request: Request): Response {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('expected websocket upgrade', { status: 426 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();

    server.addEventListener('message', (event: MessageEvent) => {
      const raw = typeof event.data === 'string' ? event.data : '';
      this.onMessage(server, raw);
    });
    server.addEventListener('close', () => {
      this.onClose(server);
    });
    server.addEventListener('error', () => {
      this.onClose(server);
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  private onMessage(ws: WebSocket, raw: string): void {
    const result = decodeClientMessage(raw);
    if (!result.ok) {
      this.sendTo(ws, { type: 'error', code: 'unknown', message: result.reason });
      return;
    }
    const msg = result.value;

    switch (msg.type) {
      case 'join':
        this.handleJoin(ws, msg);
        break;
      case 'move':
        this.handleMove(ws, msg);
        break;
      case 'ping':
        this.sendTo(ws, { type: 'pong', t: msg.t });
        break;
    }
  }

  private handleJoin(ws: WebSocket, msg: Extract<ClientMessage, { type: 'join' }>): void {
    if (msg.protocolVersion !== PROTOCOL_VERSION) {
      this.sendTo(ws, {
        type: 'error',
        code: 'protocol_mismatch',
        message: `expected v${PROTOCOL_VERSION.toString()}, got v${msg.protocolVersion.toString()}`,
      });
      ws.close();
      return;
    }

    this.matchId = msg.matchId;

    const existing = this.slots.findIndex((s) => s.playerId === msg.playerId);
    if (existing >= 0) {
      const old = this.slots[existing];
      if (old && old.ws !== ws) {
        try {
          old.ws.close();
        } catch {
          /* ignore */
        }
      }
      this.slots[existing] = { ws, playerId: msg.playerId, sessionToken: msg.sessionToken };
      console.log(`rejoin: ${msg.playerId}`);
    } else {
      if (this.slots.length >= MAX_PLAYERS) {
        this.sendTo(ws, { type: 'error', code: 'match_full', message: 'match is full' });
        ws.close();
        return;
      }
      this.slots.push({ ws, playerId: msg.playerId, sessionToken: msg.sessionToken });
      console.log(`join: ${msg.playerId} (slot ${this.slots.length.toString()})`);
    }

    let gameJustStarted = false;
    if (this.gameState === null && this.slots.length >= MIN_PLAYERS_TO_START) {
      const playerIds = this.slots.map((s) => s.playerId);
      const seed = Math.floor(Math.random() * 1_000_000_000);
      this.gameState = createGame({ playerIds, seed });
      console.log(`game started: players=${playerIds.join(',')} seed=${seed.toString()}`);
      gameJustStarted = true;
    }

    this.broadcastState();

    if (gameJustStarted && this.gameState) {
      this.startTurnFor(computeActivePlayer(this.gameState));
    } else if (this.gameState && this.activeAtTurnStart) {
      // Rejoining player needs the current clock snapshot too.
      this.broadcastClock();
    }

    this.syncLobbyRegistry();
  }

  private handleMove(ws: WebSocket, msg: Extract<ClientMessage, { type: 'move' }>): void {
    const slot = this.slots.find((s) => s.ws === ws);
    if (!slot) {
      this.sendTo(ws, { type: 'error', code: 'not_joined', message: 'must join before moving' });
      return;
    }
    if (!this.gameState) {
      this.sendTo(ws, { type: 'error', code: 'unknown', message: 'game has not started' });
      return;
    }

    const safeMove: Move = { ...msg.move, playerId: slot.playerId };

    if (!isLegalMove(this.gameState, safeMove)) {
      this.sendTo(ws, {
        type: 'error',
        code: 'illegal_move',
        message: `${safeMove.type} not legal in current state`,
      });
      return;
    }

    try {
      this.updateBankAfterAction();
      this.gameState = applyMove(this.gameState, safeMove);
      console.log(`move: ${slot.playerId} ${safeMove.type}`);
      this.afterMove();
    } catch (e) {
      const reason = e instanceof IllegalMoveError ? e.reason : 'apply failed';
      this.sendTo(ws, { type: 'error', code: 'illegal_move', message: reason });
    }
  }

  private onClose(ws: WebSocket): void {
    const slot = this.slots.find((s) => s.ws === ws);
    if (!slot) return;
    console.log(`disconnect: ${slot.playerId}`);
    this.slots = this.slots.filter((s) => s.ws !== ws);
    this.syncLobbyRegistry();
  }

  private broadcastState(): void {
    if (!this.gameState) return;
    const outcome = getOutcome(this.gameState);
    for (const slot of this.slots) {
      this.sendTo(slot.ws, {
        type: 'state',
        view: viewFor(this.gameState, slot.playerId),
        outcome,
        isResolving: false,
      });
    }
  }

  private sendTo(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(encode(msg));
    } catch (e) {
      console.error('send failed', e);
    }
  }

  // ─── Shot clock ─────────────────────────────────────────────────────────

  private startTurnFor(playerId: PlayerId): void {
    this.clearDeadline();
    if (!this.banks.has(playerId)) this.banks.set(playerId, STANDARD_BANK_INITIAL_MS);
    this.turnStartedAt = Date.now();
    this.activeAtTurnStart = playerId;
    const bank = this.banks.get(playerId) ?? STANDARD_BANK_INITIAL_MS;
    const deadline = STANDARD_BUDGET_MS + bank;
    this.deadlineTimer = setTimeout(() => {
      this.handleTimeout(playerId);
    }, deadline);
    this.broadcastClock();
  }

  private clearDeadline(): void {
    if (this.deadlineTimer !== null) {
      clearTimeout(this.deadlineTimer);
      this.deadlineTimer = null;
    }
  }

  private updateBankAfterAction(): void {
    if (this.activeAtTurnStart === null || this.turnStartedAt === null) return;
    const elapsed = Date.now() - this.turnStartedAt;
    const current = this.banks.get(this.activeAtTurnStart) ?? STANDARD_BANK_INITIAL_MS;
    const updated = Math.max(0, current + STANDARD_BUDGET_MS - elapsed);
    this.banks.set(this.activeAtTurnStart, updated);
  }

  private handleTimeout(playerId: PlayerId): void {
    if (!this.gameState) return;
    if (getOutcome(this.gameState).ended) return;
    const moves = getLegalMoves(this.gameState, playerId);
    const auto = pickAutoAction(moves);
    if (!auto) return;
    console.log(`timeout: ${playerId} auto-${auto.type}`);
    this.banks.set(playerId, 0);
    this.gameState = applyMove(this.gameState, auto);
    this.afterMove();
  }

  private afterMove(): void {
    this.broadcastState();
    if (!this.gameState) return;
    if (getOutcome(this.gameState).ended) {
      this.clearDeadline();
      this.activeAtTurnStart = null;
      this.turnStartedAt = null;
      return;
    }
    this.startTurnFor(computeActivePlayer(this.gameState));
  }

  private broadcastClock(): void {
    if (this.activeAtTurnStart === null || this.turnStartedAt === null) return;
    const bank = this.banks.get(this.activeAtTurnStart) ?? STANDARD_BANK_INITIAL_MS;
    for (const slot of this.slots) {
      this.sendTo(slot.ws, {
        type: 'clock',
        activePlayerId: this.activeAtTurnStart,
        budgetMs: STANDARD_BUDGET_MS,
        bankMs: bank,
        turnStartedAt: this.turnStartedAt,
      });
    }
  }

  // ─── Lobby registry sync ────────────────────────────────────────────────

  private syncLobbyRegistry(): void {
    if (!this.matchId) return;
    const shouldBeOpen = this.gameState === null && this.slots.length === 1;
    if (shouldBeOpen === this.listedAsOpen) return;
    this.listedAsOpen = shouldBeOpen;
    const action = shouldBeOpen ? 'open' : 'close';
    const stub = this.env.LOBBY_REGISTRY.get(this.env.LOBBY_REGISTRY.idFromName('main'));
    stub
      .fetch(
        new Request(`http://internal/${action}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ matchId: this.matchId }),
        }),
      )
      .catch((e: unknown) => {
        console.error(`registry ${action} failed`, e);
      });
  }
}
