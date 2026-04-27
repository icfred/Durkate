import { useState } from 'react';
import { Application } from '@pixi/react';
import './pixi/setup';
import { useLocalGame } from './game/useLocalGame';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DISCARD_X,
  DISCARD_Y,
  HAND_AREA_X,
  HAND_Y,
  OPPONENT_HAND_AREA_X,
  OPPONENT_HAND_Y,
  TABLE_AREA_X,
  TABLE_Y,
  TALON_X,
  TALON_Y,
} from './game/layout';
import { Hand } from './pixi/Hand';
import { OpponentHand } from './pixi/OpponentHand';
import { Table } from './pixi/Table';
import { Talon } from './pixi/Talon';
import { Discard } from './pixi/Discard';

const PLAYER_IDS = ['human', 'bot'] as const;
const LOCAL_PLAYER_ID = 'human';

export function App() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const game = useLocalGame({
    playerIds: PLAYER_IDS,
    localPlayerId: LOCAL_PLAYER_ID,
    seed,
  });
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const opponent = game.view.opponents[0];
  const opponentCardCount = opponent?.cardCount ?? 0;

  const isMyAttack = !game.outcome.ended && game.state.attackerId === LOCAL_PLAYER_ID;
  const isMyDefense = !game.outcome.ended && game.state.defenderId === LOCAL_PLAYER_ID;
  const phase = game.outcome.ended
    ? 'ended'
    : isMyAttack
      ? 'attack'
      : isMyDefense
        ? 'defend'
        : 'wait';

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        background: '#0e0e14',
        color: '#ddd',
        minHeight: '100vh',
        padding: '1rem',
      }}
    >
      <div style={{ maxWidth: CANVAS_WIDTH, margin: '0 auto' }}>
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 12,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>durak</h1>
            <p style={{ color: '#888', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
              you vs random-bot · trump: {game.view.trump} · phase: {phase}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = Math.floor(Math.random() * 1_000_000);
              setSeed(next);
              setSelected(null);
              setHovered(null);
              game.reset(next);
            }}
            style={{
              padding: '0.4rem 0.9rem',
              background: '#2a2a40',
              color: '#ddd',
              border: '1px solid #404060',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            new game
          </button>
        </header>

        <Application width={CANVAS_WIDTH} height={CANVAS_HEIGHT} background={0x16161e} antialias>
          <OpponentHand
            cardCount={opponentCardCount}
            x={OPPONENT_HAND_AREA_X}
            y={OPPONENT_HAND_Y}
          />
          <Talon
            count={game.view.talonSize}
            trumpCard={game.view.trumpCard}
            x={TALON_X}
            y={TALON_Y}
          />
          <Discard count={game.view.discardSize} x={DISCARD_X} y={DISCARD_Y} />
          <Table slots={game.view.table} x={TABLE_AREA_X} y={TABLE_Y} />
          <Hand
            cards={game.view.hand}
            x={HAND_AREA_X}
            y={HAND_Y}
            {...(selected !== null && { selectedIndex: selected })}
            {...(hovered !== null && { hoveredIndex: hovered })}
            onCardClick={(i) => {
              setSelected((s) => (s === i ? null : i));
            }}
            onCardHover={setHovered}
          />
        </Application>
      </div>
    </main>
  );
}
