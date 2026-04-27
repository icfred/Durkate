import type { Move } from '../rules/moves';
import type { Outcome } from '../rules/end';
import type { PlayerView, PlayerId } from '../rules/state';

export const PROTOCOL_VERSION = 2;

export type ServerErrorCode =
  | 'protocol_mismatch'
  | 'illegal_move'
  | 'match_full'
  | 'not_joined'
  | 'unknown_match'
  | 'unknown';

export type ClientMessage =
  | {
      readonly type: 'join';
      readonly protocolVersion: number;
      readonly matchId: string;
      readonly playerId: PlayerId;
      readonly sessionToken: string;
    }
  | { readonly type: 'move'; readonly move: Move }
  | { readonly type: 'ping'; readonly t: number };

export type ServerMessage =
  | {
      readonly type: 'state';
      readonly view: PlayerView;
      readonly outcome: Outcome;
      readonly isResolving: boolean;
    }
  | { readonly type: 'error'; readonly code: ServerErrorCode; readonly message: string }
  | {
      readonly type: 'clock';
      readonly activePlayerId: PlayerId;
      readonly budgetMs: number;
      readonly bankMs: number;
      readonly turnStartedAt: number;
    }
  | {
      readonly type: 'peer-disconnected';
      readonly playerId: PlayerId;
      readonly graceRemainingMs: number;
    }
  | { readonly type: 'pong'; readonly t: number };

export type ClientMessageType = ClientMessage['type'];
export type ServerMessageType = ServerMessage['type'];
