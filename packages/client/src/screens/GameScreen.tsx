import { useEffect, useState } from 'react';
import { Application } from '@pixi/react';
import { useLocalGame } from '../game/useLocalGame';
import { computeLayout } from '../game/layout';
import { useGameInput } from '../hooks/useGameInput';
import { useWindowSize } from '../hooks/useWindowSize';
import { computeHints, reasonCardIllegal, targetStateFor } from '../game/hints';
import { useSfx } from '../audio/useSfx';
import { theme } from '../theme';
import { Hand } from '../pixi/Hand';
import { OpponentHand } from '../pixi/OpponentHand';
import { Table } from '../pixi/Table';
import { Talon } from '../pixi/Talon';
import { Discard } from '../pixi/Discard';
import { Button } from '../pixi/Button';
import { PhaseBadge } from '../pixi/PhaseBadge';
import { SortFlash } from '../pixi/SortFlash';
import { HudPrompt } from '../ui/HudPrompt';
import { EndScreen } from '../ui/EndScreen';

const PLAYER_IDS = ['human', 'bot'] as const;
const LOCAL_PLAYER_ID = 'human';

const SORT_LABEL = {
  rank: 'sorted by rank',
  suit: 'sorted by suit',
  draw: 'sort: draw order',
} as const;

const BUTTON_WIDTH = 110;
const BUTTON_GAP = 8;

export function GameScreen() {
  const sfx = useSfx();

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const game = useLocalGame({
    playerIds: PLAYER_IDS,
    localPlayerId: LOCAL_PLAYER_ID,
    seed,
  });

  const input = useGameInput({
    view: game.view,
    localPlayerId: LOCAL_PLAYER_ID,
    dispatch: (move) => {
      switch (move.type) {
        case 'attack':
        case 'throw-in':
        case 'defend':
          sfx('card-snap');
          break;
        case 'take':
          sfx('card-take');
          break;
        case 'pass':
          sfx('card-pass');
          break;
      }
      game.dispatch(move);
    },
    enabled: !game.outcome.ended && !game.isResolving,
  });

  const size = useWindowSize();
  const layout = computeLayout(size.width, size.height);

  const [sortFlash, setSortFlash] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  useEffect(() => {
    setSortFlash(SORT_LABEL[input.sortMode]);
    setFlashKey((k) => k + 1);
    sfx('card-flip');
  }, [input.sortMode, sfx]);

  // Round-end sound when transition starts.
  useEffect(() => {
    if (game.isResolving) sfx('round-end-clean');
  }, [game.isResolving, sfx]);

  // Game-end stinger.
  useEffect(() => {
    if (!game.outcome.ended) return;
    const lost = game.outcome.durak === LOCAL_PLAYER_ID;
    sfx(lost ? 'game-lose' : 'game-win');
    sfx('game-stamp');
  }, [game.outcome.ended, game.outcome.durak, sfx]);

  const hints = computeHints(game.state, LOCAL_PLAYER_ID);
  const opponent = game.view.opponents[0];
  const opponentCardCount = opponent?.cardCount ?? 0;

  const isMyAttack = !game.outcome.ended && game.state.attackerId === LOCAL_PLAYER_ID;
  const isMyDefense = !game.outcome.ended && game.state.defenderId === LOCAL_PLAYER_ID;

  const phaseText = game.isResolving
    ? 'ROUND END'
    : game.outcome.ended
      ? 'GAME OVER'
      : isMyAttack && game.view.table.length === 0
        ? 'YOUR ATTACK'
        : isMyDefense
          ? 'YOUR DEFENSE'
          : isMyAttack
            ? 'YOUR THROW-IN'
            : 'OPPONENT';
  const phaseAccent: 'you' | 'opponent' | 'neutral' = game.isResolving
    ? 'neutral'
    : game.outcome.ended
      ? 'neutral'
      : isMyAttack || isMyDefense
        ? 'you'
        : 'opponent';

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

  const startNewGame = () => {
    const next = Math.floor(Math.random() * 1_000_000);
    setSeed(next);
    game.reset(next);
  };

  const buttons = [
    { label: 'take (T)', onClick: input.take, enabled: hints.canTake },
    { label: 'pass (P)', onClick: input.pass, enabled: hints.canPass },
    { label: 'sort (C)', onClick: input.cycleSortMode, enabled: true },
    { label: 'new game', onClick: startNewGame, enabled: true },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <Application
        width={size.width}
        height={size.height}
        background={theme.color.surface}
        antialias
        resolution={window.devicePixelRatio || 1}
        autoDensity
      >
        <PhaseBadge
          text={phaseText}
          x={layout.phaseBadge.x}
          y={layout.phaseBadge.y}
          accent={phaseAccent}
        />

        <Talon
          count={game.view.talonSize}
          trumpCard={game.view.trumpCard}
          x={layout.talon.x}
          y={layout.talon.y}
        />
        <Discard count={game.view.discardSize} x={layout.discard.x} y={layout.discard.y} />

        <OpponentHand
          cardCount={opponentCardCount}
          x={layout.opponentHand.x}
          y={layout.opponentHand.y}
          areaWidth={layout.opponentHand.areaWidth}
        />

        <Table
          slots={game.view.table}
          x={layout.table.x}
          y={layout.table.y}
          areaWidth={layout.table.areaWidth}
          {...(isMyDefense &&
            !game.isResolving && { focusedAttackIndex: input.focusedAttackIndex })}
          {...(focusedTargetState && { focusedTargetState })}
        />

        <Hand
          cards={input.displayedHand}
          x={layout.hand.x}
          y={layout.hand.y}
          areaWidth={layout.hand.areaWidth}
          {...(input.selectedIndex !== null && { selectedIndex: input.selectedIndex })}
          {...(input.hoveredIndex !== null && { hoveredIndex: input.hoveredIndex })}
          legalCardKeys={hints.legalCardKeys}
          onCardClick={(i) => {
            if (input.selectedIndex === i) {
              input.commit();
            } else {
              sfx('ui-click');
              input.selectCard(i);
            }
          }}
          onCardHover={input.setHoveredIndex}
        />

        <SortFlash
          key={flashKey}
          message={sortFlash}
          x={layout.sortFlash.x}
          y={layout.sortFlash.y}
        />

        {buttons.map((b, i) => (
          <Button
            key={b.label}
            label={b.label}
            x={layout.buttonRow.x - (buttons.length - i) * (BUTTON_WIDTH + BUTTON_GAP) + BUTTON_GAP}
            y={layout.buttonRow.y}
            enabled={b.enabled}
            onClick={b.onClick}
          />
        ))}
      </Application>

      <HudPrompt text={promptText} tone={promptTone} />
      <EndScreen
        outcome={game.outcome}
        localPlayerId={LOCAL_PLAYER_ID}
        onPlayAgain={startNewGame}
      />
    </div>
  );
}
