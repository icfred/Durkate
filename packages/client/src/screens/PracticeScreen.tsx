import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalGame } from '../game/useLocalGame';
import { useDifficulty } from '../game/useDifficulty';
import { GameTable } from './GameTable';
import { postAwardMatch } from '../economy/api';
import { useEarnings } from '../ui/EarningsToast';
import { useDevGameRegistration } from '../ui/DevPanel';

const PLAYER_IDS = ['human', 'bot'] as const;
const LOCAL_PLAYER_ID = 'human';

interface PracticeScreenProps {
  readonly onExit: () => void;
}

export function PracticeScreen({ onExit }: PracticeScreenProps) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [difficulty] = useDifficulty();
  const game = useLocalGame({
    playerIds: PLAYER_IDS,
    localPlayerId: LOCAL_PLAYER_ID,
    seed,
    difficulty,
  });
  const awardedSeedRef = useRef<number | null>(null);
  const earnings = useEarnings();

  useEffect(() => {
    if (!game.outcome.ended) return;
    if (awardedSeedRef.current === seed) return;
    awardedSeedRef.current = seed;
    const won = game.outcome.durak !== LOCAL_PLAYER_ID;
    postAwardMatch('practice', won)
      .then((res) => {
        earnings.push(res.awarded.coins, res.awarded.xp);
      })
      .catch((e: unknown) => {
        console.warn('practice award failed', e);
      });
  }, [game.outcome, seed, earnings]);

  const resetWithFreshSeed = useCallback(() => {
    const next = Math.floor(Math.random() * 1_000_000);
    setSeed(next);
    game.reset(next);
    awardedSeedRef.current = null;
  }, [game]);

  useDevGameRegistration(
    useMemo(() => ({ dev: game.dev, onReset: resetWithFreshSeed }), [game.dev, resetWithFreshSeed]),
  );

  return (
    <GameTable
      state={game.state}
      view={game.view}
      outcome={game.outcome}
      isResolving={game.isResolving}
      localPlayerId={LOCAL_PLAYER_ID}
      dispatch={game.dispatch}
      clock={null}
      displayNames={{ human: 'you', bot: `bot · ${difficulty}` }}
      roundEvent={game.roundEvent}
      onAction={() => {
        if (game.outcome.ended) {
          onExit();
        } else {
          resetWithFreshSeed();
        }
      }}
      actionLabel={game.outcome.ended ? 'menu' : 'new game'}
    />
  );
}
