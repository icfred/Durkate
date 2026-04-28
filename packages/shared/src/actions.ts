import type { Card } from './cards';

export type PlayerId = string;

export type Action =
  | { kind: 'play'; card: Card }
  | { kind: 'take' }
  | { kind: 'pass' }
  | { kind: 'throwIn'; card: Card };

export type ActionKind = Action['kind'];
