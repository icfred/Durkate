import { useEffect, useRef, useState } from 'react';
import { useLocalGame } from '../game/useLocalGame';
import { useDifficulty } from '../game/useDifficulty';
import { GameTable } from './GameTable';
import { postAwardMatch } from '../economy/api';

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

  useEffect(() => {
    if (!game.outcome.ended) return;
    if (awardedSeedRef.current === seed) return;
    awardedSeedRef.current = seed;
    const won = game.outcome.durak !== LOCAL_PLAYER_ID;
    postAwardMatch('practice', won).catch((e: unknown) => {
      console.warn('practice award failed', e);
    });
  }, [game.outcome, seed]);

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
      onAction={() => {
        if (game.outcome.ended) {
          onExit();
        } else {
          const next = Math.floor(Math.random() * 1_000_000);
          setSeed(next);
          game.reset(next);
        }
      }}
      actionLabel={game.outcome.ended ? 'menu' : 'new game'}
    />
  );
}
