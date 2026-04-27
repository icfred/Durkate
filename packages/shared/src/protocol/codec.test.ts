import { describe, it, expect } from 'vitest';
import { card } from '../rules/card';
import {
  decodeClientMessage,
  decodeServerMessage,
  encode,
  PROTOCOL_VERSION,
  type ClientMessage,
  type ServerMessage,
} from './index';

describe('encode / decode — round-trip ClientMessage', () => {
  const variants: ClientMessage[] = [
    {
      type: 'join',
      protocolVersion: PROTOCOL_VERSION,
      matchId: 'ABC123',
      playerId: 'p1',
      sessionToken: 'tok-xyz',
      displayName: 'alice',
    },
    { type: 'move', move: { type: 'attack', playerId: 'p1', card: card('A', 'spades') } },
    { type: 'move', move: { type: 'take', playerId: 'p1' } },
    { type: 'ping', t: 12345 },
  ];

  for (const variant of variants) {
    it(`round-trips ${variant.type}`, () => {
      const result = decodeClientMessage(encode(variant));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toEqual(variant);
    });
  }
});

describe('encode / decode — round-trip ServerMessage', () => {
  const variants: ServerMessage[] = [
    {
      type: 'state',
      view: {
        playerId: 'p1',
        hand: [card('A', 'spades')],
        opponents: [{ id: 'p2', cardCount: 6, isOut: false }],
        talonSize: 24,
        discardSize: 0,
        trump: 'spades',
        trumpCard: card('6', 'spades'),
        table: [],
        attackerId: 'p1',
        defenderId: 'p2',
        passedPlayers: [],
      },
      outcome: { ended: false },
      isResolving: false,
      displayNames: { p1: 'alice', p2: 'bob' },
    },
    { type: 'error', code: 'illegal_move', message: 'card not in hand' },
    { type: 'clock', activePlayerId: 'p1', budgetMs: 15000, bankMs: 60000, turnStartedAt: 1000 },
    { type: 'peer-disconnected', playerId: 'p2', graceRemainingMs: 25000 },
    { type: 'pong', t: 12345 },
  ];

  for (const variant of variants) {
    it(`round-trips ${variant.type}`, () => {
      const result = decodeServerMessage(encode(variant));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toEqual(variant);
    });
  }
});

describe('decoder rejects malformed payloads', () => {
  it('rejects invalid JSON', () => {
    const r = decodeClientMessage('{not json');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('invalid_json');
  });

  it('rejects non-object', () => {
    const r = decodeClientMessage('"hello"');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('not_object');
  });

  it('rejects missing type', () => {
    const r = decodeClientMessage('{}');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('missing_type');
  });

  it('rejects unknown type', () => {
    const r = decodeClientMessage('{"type":"nope"}');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('unknown_type');
  });

  it('rejects join with missing fields', () => {
    const r = decodeClientMessage('{"type":"join"}');
    expect(r.ok).toBe(false);
  });

  it('rejects move without inner move object', () => {
    const r = decodeClientMessage('{"type":"move"}');
    expect(r.ok).toBe(false);
  });

  it('server decoder rejects state with wrong shape', () => {
    const r = decodeServerMessage(
      '{"type":"state","view":"oops","outcome":{},"isResolving":false}',
    );
    expect(r.ok).toBe(false);
  });
});
