import type { Action, PlayerId } from './actions';

export type ClientMessage =
  | { type: 'join'; matchId: string; playerId: PlayerId }
  | { type: 'action'; action: Action }
  | { type: 'leave' }
  | { type: 'ping' };

export type ServerMessage<TState = unknown> =
  | { type: 'stateSync'; state: TState; tick: number }
  | { type: 'error'; code: string; reason: string }
  | { type: 'pong' };

export type WireMessage<TState = unknown> = ClientMessage | ServerMessage<TState>;
