import {
  applyMove,
  createGame,
  decodeClientMessage,
  encode,
  getLegalMoves,
  getOutcome,
  IllegalMoveError,
  isLegalMove,
  MATCH_REWARDS,
  PROTOCOL_VERSION,
  viewFor,
  type ClientMessage,
  type GameState,
  type Move,
  type Outcome,
  type PlayerId,
  type ServerMessage,
} from '@durak/shared';
import { commitWrite } from './firestore/rest';
import { parseServiceAccount, type ServiceAccount } from './firestore/serviceAccount';

const MAX_PLAYERS = 6;
const MIN_PLAYERS_TO_START = 2;

// Standard preset (selectable in M5).
const STANDARD_BUDGET_MS = 15_000;
const STANDARD_BANK_INITIAL_MS = 60_000;

const DISCONNECT_NOTIFY_DELAY_MS = 5_000;
const DISCONNECT_FORFEIT_DELAY_MS = 30_000;

interface PlayerSlot {
  playerId: PlayerId;
  sessionToken: string;
  displayName: string;
  ws: WebSocket | null;
  disconnectedAt: number | null;
  notifyTimer: ReturnType<typeof setTimeout> | null;
  forfeitTimer: ReturnType<typeof setTimeout> | null;
}

interface MatchRoomEnv {
  readonly LOBBY_REGISTRY: DurableObjectNamespace;
  readonly SERVICE_ACCOUNT_JSON?: string;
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
 * Disconnect grace: a closed WebSocket reserves its slot for 30s; if the
 * player reconnects with the same sessionToken in that window, the game
 * continues. After 30s the player forfeits — they become the durak.
 */
export class MatchRoom {
  private gameState: GameState | null = null;
  private slots = new Map<PlayerId, PlayerSlot>();
  private matchId: string | null = null;
  private listedAsOpen = false;
  private forfeitOutcome: Outcome | null = null;
  private awardsGranted = false;

  // Shot clock state.
  private banks = new Map<PlayerId, number>();
  private turnStartedAt: number | null = null;
  private activeAtTurnStart: PlayerId | null = null;
  private deadlineTimer: ReturnType<typeof setTimeout> | null = null;
  private clockPausedAt: number | null = null;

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

    const existing = this.slots.get(msg.playerId);
    if (existing) {
      if (existing.sessionToken !== msg.sessionToken) {
        this.sendTo(ws, {
          type: 'error',
          code: 'unknown',
          message: 'session token mismatch',
        });
        ws.close();
        return;
      }
      // Reconnect.
      if (existing.ws && existing.ws !== ws) {
        try {
          existing.ws.close();
        } catch {
          /* ignore */
        }
      }
      const wasDisconnected = existing.ws === null;
      existing.ws = ws;
      existing.disconnectedAt = null;
      existing.displayName = msg.displayName;
      this.clearGraceTimers(existing);
      if (wasDisconnected) {
        console.log(`reconnect: ${msg.playerId}`);
        this.notifyPeersDisconnect(msg.playerId, 0); // signal "back"
        if (this.activeAtTurnStart === msg.playerId) this.resumeClock();
      }
    } else {
      if (this.slots.size >= MAX_PLAYERS) {
        this.sendTo(ws, { type: 'error', code: 'match_full', message: 'match is full' });
        ws.close();
        return;
      }
      this.slots.set(msg.playerId, {
        playerId: msg.playerId,
        sessionToken: msg.sessionToken,
        displayName: msg.displayName,
        ws,
        disconnectedAt: null,
        notifyTimer: null,
        forfeitTimer: null,
      });
      console.log(`join: ${msg.playerId} (slots ${this.slots.size.toString()})`);
    }

    let gameJustStarted = false;
    if (this.gameState === null && this.slots.size >= MIN_PLAYERS_TO_START) {
      const playerIds = [...this.slots.keys()];
      const seed = Math.floor(Math.random() * 1_000_000_000);
      this.gameState = createGame({ playerIds, seed });
      console.log(`game started: players=${playerIds.join(',')} seed=${seed.toString()}`);
      gameJustStarted = true;
    }

    this.broadcastState();

    if (gameJustStarted && this.gameState) {
      this.startTurnFor(computeActivePlayer(this.gameState));
    } else if (this.gameState && this.activeAtTurnStart) {
      this.broadcastClock();
    }

    this.syncLobbyRegistry();
  }

  private handleMove(ws: WebSocket, msg: Extract<ClientMessage, { type: 'move' }>): void {
    const slot = this.findSlotByWs(ws);
    if (!slot) {
      this.sendTo(ws, { type: 'error', code: 'not_joined', message: 'must join before moving' });
      return;
    }
    if (!this.gameState) {
      this.sendTo(ws, { type: 'error', code: 'unknown', message: 'game has not started' });
      return;
    }
    if (this.forfeitOutcome) return;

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
    const slot = this.findSlotByWs(ws);
    if (!slot) return;
    if (slot.ws !== ws) return; // stale close from a replaced ws — ignore.
    console.log(`disconnect: ${slot.playerId}`);
    slot.ws = null;
    slot.disconnectedAt = Date.now();

    // If no game in progress, free the slot immediately.
    if (this.gameState === null) {
      this.slots.delete(slot.playerId);
      this.syncLobbyRegistry();
      return;
    }

    if (this.forfeitOutcome ?? getOutcome(this.gameState).ended) return;

    // Pause shot clock if the disconnected player is the active turn player.
    if (this.activeAtTurnStart === slot.playerId) this.pauseClock();

    // Schedule grace events.
    slot.notifyTimer = setTimeout(() => {
      slot.notifyTimer = null;
      this.notifyPeersDisconnect(
        slot.playerId,
        DISCONNECT_FORFEIT_DELAY_MS - DISCONNECT_NOTIFY_DELAY_MS,
      );
    }, DISCONNECT_NOTIFY_DELAY_MS);
    slot.forfeitTimer = setTimeout(() => {
      slot.forfeitTimer = null;
      this.handleForfeit(slot.playerId);
    }, DISCONNECT_FORFEIT_DELAY_MS);
  }

  private findSlotByWs(ws: WebSocket): PlayerSlot | undefined {
    for (const slot of this.slots.values()) {
      if (slot.ws === ws) return slot;
    }
    return undefined;
  }

  private clearGraceTimers(slot: PlayerSlot): void {
    if (slot.notifyTimer !== null) {
      clearTimeout(slot.notifyTimer);
      slot.notifyTimer = null;
    }
    if (slot.forfeitTimer !== null) {
      clearTimeout(slot.forfeitTimer);
      slot.forfeitTimer = null;
    }
  }

  private notifyPeersDisconnect(playerId: PlayerId, graceRemainingMs: number): void {
    const msg: ServerMessage = {
      type: 'peer-disconnected',
      playerId,
      graceRemainingMs,
    };
    for (const slot of this.slots.values()) {
      if (!slot.ws) continue;
      if (slot.playerId === playerId) continue;
      this.sendTo(slot.ws, msg);
    }
  }

  private handleForfeit(playerId: PlayerId): void {
    if (!this.gameState) return;
    if (getOutcome(this.gameState).ended) return;
    if (this.forfeitOutcome) return;
    console.log(`forfeit: ${playerId}`);
    const winners = this.gameState.playerIds.filter((p) => p !== playerId);
    this.forfeitOutcome = { ended: true, durak: playerId, winners };
    this.clearDeadline();
    this.activeAtTurnStart = null;
    this.turnStartedAt = null;
    this.clockPausedAt = null;
    this.broadcastState();
    this.maybeAwardMatch(this.forfeitOutcome);
  }

  private effectiveOutcome(): Outcome {
    if (this.forfeitOutcome) return this.forfeitOutcome;
    if (!this.gameState) return { ended: false };
    return getOutcome(this.gameState);
  }

  /**
   * Credit each non-durak player with the per-match reward. Idempotent: a
   * single match instance will only fire awards once even if `broadcastState`
   * is called repeatedly during reconnects.
   *
   * Player IDs are Firebase UIDs (the client passes `auth.user.uid` as the
   * playerId). Worst-case spoofing risk — credits go to the spoofer's own
   * account — is acceptable here since farming requires finishing a real
   * match against a real opponent. Token verification on join is a follow-up.
   */
  private maybeAwardMatch(outcome: Outcome): void {
    if (this.awardsGranted) return;
    if (!outcome.ended) return;
    if (!this.gameState) return;
    if (!this.env.SERVICE_ACCOUNT_JSON) return;

    this.awardsGranted = true;
    let sa: ServiceAccount;
    try {
      sa = parseServiceAccount(this.env.SERVICE_ACCOUNT_JSON);
    } catch (e) {
      console.error('award: bad service account', e);
      return;
    }

    // Treat 1v1 by default; M9 will pass mode through and switch to 6-ffa.
    const matchType = '1v1';
    const players = this.gameState.playerIds;
    const writes: Promise<void>[] = [];
    for (const pid of players) {
      const won = outcome.durak !== pid;
      const reward = MATCH_REWARDS[matchType][won ? 'win' : 'loss'];
      writes.push(
        commitWrite(sa, `users/${pid}`, {
          increments: { coins: reward.coins, xp: reward.xp },
        }).catch((e: unknown) => {
          console.error(`award failed for ${pid}`, e);
        }),
      );
    }
    void Promise.all(writes);
  }

  private broadcastState(): void {
    if (!this.gameState) return;
    const outcome = this.effectiveOutcome();
    const displayNames: Record<PlayerId, string> = {};
    for (const slot of this.slots.values()) {
      displayNames[slot.playerId] = slot.displayName;
    }
    for (const slot of this.slots.values()) {
      if (!slot.ws) continue;
      this.sendTo(slot.ws, {
        type: 'state',
        view: viewFor(this.gameState, slot.playerId),
        outcome,
        isResolving: false,
        displayNames,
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
    this.clockPausedAt = null;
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
    if (this.forfeitOutcome) return;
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
    const outcome = this.effectiveOutcome();
    if (outcome.ended) {
      this.clearDeadline();
      this.activeAtTurnStart = null;
      this.turnStartedAt = null;
      this.maybeAwardMatch(outcome);
      return;
    }
    this.startTurnFor(computeActivePlayer(this.gameState));
  }

  private pauseClock(): void {
    if (this.clockPausedAt !== null) return;
    if (this.turnStartedAt === null || this.activeAtTurnStart === null) return;
    this.clearDeadline();
    this.clockPausedAt = Date.now();
  }

  private resumeClock(): void {
    if (this.clockPausedAt === null) return;
    if (this.turnStartedAt === null || this.activeAtTurnStart === null) {
      this.clockPausedAt = null;
      return;
    }
    const player = this.activeAtTurnStart;
    const pauseDuration = Date.now() - this.clockPausedAt;
    this.turnStartedAt += pauseDuration;
    this.clockPausedAt = null;
    const elapsed = Date.now() - this.turnStartedAt;
    const bank = this.banks.get(player) ?? STANDARD_BANK_INITIAL_MS;
    const remaining = STANDARD_BUDGET_MS + bank - elapsed;
    if (remaining <= 0) {
      this.handleTimeout(player);
      return;
    }
    this.deadlineTimer = setTimeout(() => {
      this.handleTimeout(player);
    }, remaining);
    this.broadcastClock();
  }

  private broadcastClock(): void {
    if (this.activeAtTurnStart === null || this.turnStartedAt === null) return;
    const bank = this.banks.get(this.activeAtTurnStart) ?? STANDARD_BANK_INITIAL_MS;
    const msg: ServerMessage = {
      type: 'clock',
      activePlayerId: this.activeAtTurnStart,
      budgetMs: STANDARD_BUDGET_MS,
      bankMs: bank,
      turnStartedAt: this.turnStartedAt,
    };
    for (const slot of this.slots.values()) {
      if (!slot.ws) continue;
      this.sendTo(slot.ws, msg);
    }
  }

  // ─── Lobby registry sync ────────────────────────────────────────────────

  private syncLobbyRegistry(): void {
    if (!this.matchId) return;
    const connectedCount = [...this.slots.values()].filter((s) => s.ws !== null).length;
    const shouldBeOpen = this.gameState === null && connectedCount === 1;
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
