import { useState } from 'react';
import { Application } from '@pixi/react';
import type { Card as CardData } from '@durak/shared';
import './pixi/setup';
import { Card, CARD_WIDTH } from './pixi/Card';

interface Sample {
  readonly card?: CardData;
  readonly label: string;
}

const SAMPLES: readonly Sample[] = [
  { card: { rank: 'A', suit: 'spades' }, label: 'A♠' },
  { card: { rank: 'K', suit: 'hearts' }, label: 'K♥' },
  { card: { rank: 'Q', suit: 'diamonds' }, label: 'Q♦' },
  { card: { rank: '10', suit: 'clubs' }, label: '10♣' },
  { label: 'back' },
];

export function App() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const stageWidth = 20 + SAMPLES.length * (CARD_WIDTH + 20);
  const stageHeight = 220;

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        padding: '1.5rem',
        color: '#ddd',
        background: '#0e0e14',
        minHeight: '100vh',
      }}
    >
      <h1 style={{ margin: 0, fontSize: 22 }}>durak</h1>
      <p style={{ color: '#888', fontSize: 13, marginTop: 4 }}>
        m2/1: card primitives. hover or click to test states.
      </p>

      <div style={{ marginTop: 24 }}>
        <Application width={stageWidth} height={stageHeight} background={0x16161e} antialias>
          {SAMPLES.map((s, i) => (
            <Card
              key={i}
              card={s.card}
              x={20 + i * (CARD_WIDTH + 20)}
              y={70}
              hover={hovered === i}
              selected={selected === i}
              onPointerEnter={() => {
                setHovered(i);
              }}
              onPointerLeave={() => {
                setHovered((h) => (h === i ? null : h));
              }}
              onClick={() => {
                setSelected((s2) => (s2 === i ? null : i));
              }}
            />
          ))}
        </Application>

        <div style={{ marginTop: 12, fontSize: 13, color: '#888' }}>
          {SAMPLES.map((s, i) => (
            <span
              key={i}
              style={{
                display: 'inline-block',
                width: CARD_WIDTH + 20,
                textAlign: 'center',
                paddingLeft: i === 0 ? 20 : 0,
              }}
            >
              {s.label}
            </span>
          ))}
        </div>
      </div>
    </main>
  );
}
