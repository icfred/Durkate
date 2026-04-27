import { useState } from 'react';
import { Application, useExtend } from '@pixi/react';
import { Container, Graphics, Text } from 'pixi.js';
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
import { useGameInput } from './hooks/useGameInput';
import { computeHints, reasonCardIllegal, targetStateFor } from './game/hints';
import { HudPrompt } from './ui/HudPrompt';
import { EndScreen } from './ui/EndScreen';

const PLAYER_IDS = ['human', 'bot'] as const;
const LOCAL_PLAYER_ID = 'human';

export function App() {
  useExtend({ Container, Graphics, Text });
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const game = useLocalGame({
    playerIds: PLAYER_IDS,
    localPlayerId: LOCAL_PLAYER_ID,
    seed,
  });

  const input = useGameInput({
    view: game.view,
    localPlayerId: LOCAL_PLAYER_ID,
    dispatch: game.dispatch,
    enabled: !game.outcome.ended,
  });

  const opponent = game.view.opponents[0];
  const opponentCardCount = opponent?.cardCount ?? 0;

  const hints = computeHints(game.state, LOCAL_PLAYER_ID);

  const isMyAttack = !game.outcome.ended && game.state.attackerId === LOCAL_PLAYER_ID;
  const isMyDefense = !game.outcome.ended && game.state.defenderId === LOCAL_PLAYER_ID;
  const phase = game.outcome.ended
    ? 'ended'
    : isMyAttack && game.view.table.length === 0
      ? 'your attack'
      : isMyDefense
        ? 'your defense'
        : 'waiting…';

  const focusCard =
    input.selectedIndex !== null
      ? input.displayedHand[input.selectedIndex]
      : input.hoveredIndex !== null
        ? input.displayedHand[input.hoveredIndex]
        : undefined;
  const focusedTargetState = targetStateFor(
    game.view,
    focusCard,
    LOCAL_PLAYER_ID,
    input.focusedAttackIndex,
  );

  const hoveredCard =
    input.hoveredIndex !== null ? input.displayedHand[input.hoveredIndex] : undefined;
  const hoveredReason = hoveredCard
    ? reasonCardIllegal(game.view, hoveredCard, LOCAL_PLAYER_ID, hints, input.focusedAttackIndex)
    : null;

  const promptText = hoveredReason ?? hints.stuckPrompt;
  const promptTone: 'neutral' | 'warn' = hoveredReason ? 'warn' : 'neutral';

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
            gap: 16,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>durak</h1>
            <p style={{ color: '#888', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
              you vs random-bot · trump {game.view.trump} · {phase} · sort: {input.sortMode}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={input.take} disabled={!hints.canTake} style={btnStyle}>
              take (T)
            </button>
            <button type="button" onClick={input.pass} disabled={!hints.canPass} style={btnStyle}>
              pass (P)
            </button>
            <button type="button" onClick={input.cycleSortMode} style={btnStyle}>
              sort (C)
            </button>
            <button
              type="button"
              onClick={() => {
                const next = Math.floor(Math.random() * 1_000_000);
                setSeed(next);
                game.reset(next);
              }}
              style={btnStyle}
            >
              new game
            </button>
          </div>
        </header>

        <div style={{ position: 'relative' }}>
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
            <Table
              slots={game.view.table}
              x={TABLE_AREA_X}
              y={TABLE_Y}
              {...(isMyDefense && { focusedAttackIndex: input.focusedAttackIndex })}
              {...(focusedTargetState && { focusedTargetState })}
            />
            <Hand
              cards={input.displayedHand}
              x={HAND_AREA_X}
              y={HAND_Y}
              {...(input.selectedIndex !== null && { selectedIndex: input.selectedIndex })}
              {...(input.hoveredIndex !== null && { hoveredIndex: input.hoveredIndex })}
              legalCardKeys={hints.legalCardKeys}
              onCardClick={(i) => {
                if (input.selectedIndex === i) {
                  input.commit();
                } else {
                  input.selectCard(i);
                }
              }}
              onCardHover={input.setHoveredIndex}
            />
          </Application>
          <HudPrompt text={promptText} tone={promptTone} />
          <EndScreen
            outcome={game.outcome}
            localPlayerId={LOCAL_PLAYER_ID}
            onPlayAgain={() => {
              const next = Math.floor(Math.random() * 1_000_000);
              setSeed(next);
              game.reset(next);
            }}
          />
        </div>

        <footer style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
          ←/→ select card · ↑/↓ pick attack to defend · enter/space commit · C sort · T take · P
          pass · esc deselect
        </footer>
      </div>
    </main>
  );
}

const btnStyle: React.CSSProperties = {
  padding: '0.4rem 0.9rem',
  background: '#2a2a40',
  color: '#ddd',
  border: '1px solid #404060',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 13,
};
