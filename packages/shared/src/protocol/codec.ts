import type { ClientMessage, ServerMessage } from './messages';

export type DecodeResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: string };

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isString = (v: unknown): v is string => typeof v === 'string';
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';

export const encode = (msg: ClientMessage | ServerMessage): string => JSON.stringify(msg);

const parseJson = (raw: string): DecodeResult<unknown> => {
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
};

export const decodeClientMessage = (raw: string): DecodeResult<ClientMessage> => {
  const parsed = parseJson(raw);
  if (!parsed.ok) return parsed;
  if (!isObject(parsed.value)) return { ok: false, reason: 'not_object' };
  const obj = parsed.value;
  if (!isString(obj.type)) return { ok: false, reason: 'missing_type' };

  switch (obj.type) {
    case 'join': {
      if (!isNumber(obj.protocolVersion)) return { ok: false, reason: 'bad_protocolVersion' };
      if (!isString(obj.matchId)) return { ok: false, reason: 'bad_matchId' };
      if (!isString(obj.playerId)) return { ok: false, reason: 'bad_playerId' };
      if (!isString(obj.sessionToken)) return { ok: false, reason: 'bad_sessionToken' };
      if (!isString(obj.displayName)) return { ok: false, reason: 'bad_displayName' };
      return { ok: true, value: obj as unknown as ClientMessage };
    }
    case 'move': {
      if (!isObject(obj.move)) return { ok: false, reason: 'bad_move' };
      // Don't deeply validate Move shape — `isLegalMove` will reject illegal moves
      // and `applyMove` will throw IllegalMoveError on garbage.
      return { ok: true, value: obj as unknown as ClientMessage };
    }
    case 'ping': {
      if (!isNumber(obj.t)) return { ok: false, reason: 'bad_t' };
      return { ok: true, value: obj as unknown as ClientMessage };
    }
    default:
      return { ok: false, reason: 'unknown_type' };
  }
};

export const decodeServerMessage = (raw: string): DecodeResult<ServerMessage> => {
  const parsed = parseJson(raw);
  if (!parsed.ok) return parsed;
  if (!isObject(parsed.value)) return { ok: false, reason: 'not_object' };
  const obj = parsed.value;
  if (!isString(obj.type)) return { ok: false, reason: 'missing_type' };

  switch (obj.type) {
    case 'state': {
      if (!isObject(obj.view)) return { ok: false, reason: 'bad_view' };
      if (!isObject(obj.outcome)) return { ok: false, reason: 'bad_outcome' };
      if (!isBoolean(obj.isResolving)) return { ok: false, reason: 'bad_isResolving' };
      if (!isObject(obj.displayNames)) return { ok: false, reason: 'bad_displayNames' };
      return { ok: true, value: obj as unknown as ServerMessage };
    }
    case 'error': {
      if (!isString(obj.code)) return { ok: false, reason: 'bad_code' };
      if (!isString(obj.message)) return { ok: false, reason: 'bad_message' };
      return { ok: true, value: obj as unknown as ServerMessage };
    }
    case 'clock': {
      if (!isString(obj.activePlayerId)) return { ok: false, reason: 'bad_activePlayerId' };
      if (!isNumber(obj.budgetMs)) return { ok: false, reason: 'bad_budgetMs' };
      if (!isNumber(obj.bankMs)) return { ok: false, reason: 'bad_bankMs' };
      if (!isNumber(obj.turnStartedAt)) return { ok: false, reason: 'bad_turnStartedAt' };
      return { ok: true, value: obj as unknown as ServerMessage };
    }
    case 'peer-disconnected': {
      if (!isString(obj.playerId)) return { ok: false, reason: 'bad_playerId' };
      if (!isNumber(obj.graceRemainingMs)) return { ok: false, reason: 'bad_graceRemainingMs' };
      return { ok: true, value: obj as unknown as ServerMessage };
    }
    case 'pong': {
      if (!isNumber(obj.t)) return { ok: false, reason: 'bad_t' };
      return { ok: true, value: obj as unknown as ServerMessage };
    }
    default:
      return { ok: false, reason: 'unknown_type' };
  }
};
