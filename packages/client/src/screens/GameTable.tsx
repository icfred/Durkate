import { useEffect, useState } from 'react';
import { Application } from '@pixi/react';
import type { GameState, Move, Outcome, PlayerId, PlayerView } from '@durak/shared';
import type { RoundEvent } from '../game/useLocalGame';
import { useGameInput } from '../hooks/useGameInput';
import { useWindowSize } from '../hooks/useWindowSize';
import { computeLayout } from '../game/layout';
import { computeHints, reasonCardIllegal, targetStateFor } from '../game/hints';
import { useSfx } from '../audio/useSfx';
import { Hand } from '../pixi/Hand';
import { Table } from '../pixi/Table';
import { Talon } from '../pixi/Talon';
import { Discard } from '../pixi/Discard';
import { Button } from '../pixi/Button';
import { PhaseBadge } from '../pixi/PhaseBadge';
import { SortFlash } from '../pixi/SortFlash';
import { ClockDisplay, type ClockSnapshot } from '../pixi/ClockDisplay';
import { HudPrompt } from '../ui/HudPrompt';
import { EndScreen } from '../ui/EndScreen';
import { RankBadge } from '../ui/RankBadge';
import { ActionStamp } from '../ui/ActionStamp';
import { PlayerBanner, type BannerRole } from '../ui/PlayerBanner';
import { useUserProfile } from '../auth/useUserProfile';

const SORT_LABEL = {
  rank: 'sorted by rank',
  suit: 'sorted by suit',
  draw: 'sort: draw order',
} as const;

const BUTTON_WIDTH = 110;
const BUTTON_GAP = 8;

// Logical stage dimensions — match the design-system mockups (table-hifi.html).
// Everything inside `<div style={stageStyle}>` is positioned in this 1280×720
// coordinate space; CSS transform scales it to the viewport.
const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 720;

interface GameTableProps {
  readonly state: GameState;
  readonly view: PlayerView;
  readonly outcome: Outcome;
  readonly isResolving: boolean;
  readonly localPlayerId: PlayerId;
  readonly dispatch: (move: Move) => void;
  readonly onAction: () => void;
  readonly actionLabel: string;
  readonly clock: ClockSnapshot | null;
  readonly displayNames: Readonly<Record<PlayerId, string>>;
  readonly roundEvent?: RoundEvent | null;
}

export function GameTable({
  state,
  view,
  outcome,
  isResolving,
  localPlayerId,
  dispatch,
  onAction,
  actionLabel,
  clock,
  displayNames,
  roundEvent,
}: GameTableProps) {
  const sfx = useSfx();
  const { profile } = useUserProfile();

  const input = useGameInput({
    view,
    localPlayerId,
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
      dispatch(move);
    },
    enabled: !outcome.ended && !isResolving,
  });

  const size = useWindowSize();
  const layout = computeLayout(STAGE_WIDTH, STAGE_HEIGHT);
  const stageScale = Math.min(size.width / STAGE_WIDTH, size.height / STAGE_HEIGHT);
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const pixiResolution = Math.max(1, stageScale * dpr);

  const [sortFlash, setSortFlash] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  useEffect(() => {
    setSortFlash(SORT_LABEL[input.sortMode]);
    setFlashKey((k) => k + 1);
    sfx('card-flip');
  }, [input.sortMode, sfx]);

  useEffect(() => {
    if (isResolving) sfx('round-end-clean');
  }, [isResolving, sfx]);

  useEffect(() => {
    if (!outcome.ended) return;
    const lost = outcome.durak === localPlayerId;
    sfx(lost ? 'game-lose' : 'game-win');
    sfx('game-stamp');
  }, [outcome.ended, outcome.durak, localPlayerId, sfx]);

  const hints = computeHints(state, localPlayerId);
  const opponent = view.opponents[0];
  const opponentCardCount = opponent?.cardCount ?? 0;
  const opponentName = opponent ? (displayNames[opponent.id] ?? 'opponent') : 'opponent';

  const opponentRole: BannerRole = opponent?.isOut
    ? 'out'
    : !outcome.ended && opponent?.id === state.attackerId
      ? 'attacker'
      : !outcome.ended && opponent?.id === state.defenderId
        ? 'defender'
        : 'idle';
  const localRole: BannerRole = outcome.ended
    ? outcome.durak === localPlayerId
      ? 'out'
      : 'idle'
    : state.attackerId === localPlayerId
      ? 'attacker'
      : state.defenderId === localPlayerId
        ? 'defender'
        : 'idle';
  const localCardCount = view.hand.length;
  const localName = displayNames[localPlayerId] ?? 'you';

  const isMyAttack = !outcome.ended && state.attackerId === localPlayerId;
  const isMyDefense = !outcome.ended && state.defenderId === localPlayerId;

  const phaseText = isResolving
    ? 'ROUND END'
    : outcome.ended
      ? 'GAME OVER'
      : isMyAttack && view.table.length === 0
        ? 'YOUR ATTACK'
        : isMyDefense
          ? 'YOUR DEFENSE'
          : isMyAttack
            ? 'YOUR THROW-IN'
            : 'OPPONENT';
  const phaseAccent: 'you' | 'opponent' | 'neutral' = isResolving
    ? 'neutral'
    : outcome.ended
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
    view,
    focusCard,
    localPlayerId,
    input.focusedAttackIndex,
  );

  const hoveredCard =
    input.hoveredIndex !== null ? input.displayedHand[input.hoveredIndex] : undefined;
  const hoveredReason = hoveredCard
    ? reasonCardIllegal(view, hoveredCard, localPlayerId, hints, input.focusedAttackIndex)
    : null;

  const promptText = hoveredReason ?? hints.stuckPrompt;
  const promptTone: 'neutral' | 'warn' = hoveredReason ? 'warn' : 'neutral';

  const buttons = [
    { label: 'take (T)', onClick: input.take, enabled: hints.canTake },
    { label: 'pass (P)', onClick: input.pass, enabled: hints.canPass },
    { label: 'sort (C)', onClick: input.cycleSortMode, enabled: true },
    { label: actionLabel, onClick: onAction, enabled: true },
  ];

  const equippedFelt = profile?.equippedCosmetics.felt;
  const equippedAvatar = profile?.equippedCosmetics.avatar;
  const equippedBanner = profile?.equippedCosmetics.banner;
  const equippedCardBack = profile?.equippedCosmetics.cardBack;

  return (
    <div
      style={
        equippedFelt
          ? {
              ...tableWrapperStyle,
              background: `url('/sprites/${equippedFelt}.png') center/cover, var(--bureau-100)`,
              imageRendering: 'pixelated' as const,
            }
          : tableWrapperStyle
      }
    >
      <div style={feltStyle} aria-hidden />
      <div style={grainStyle} aria-hidden />
      <div
        style={{
          ...stageStyle,
          transform: `scale(${stageScale.toString()})`,
        }}
      >
        <div style={canvasLayerStyle}>
          <Application
            key={`r${pixiResolution.toFixed(2)}`}
            width={STAGE_WIDTH}
            height={STAGE_HEIGHT}
            backgroundAlpha={0}
            antialias
            resolution={pixiResolution}
            autoDensity
          >
        <PhaseBadge
          text={phaseText}
          x={layout.phaseBadge.x}
          y={layout.phaseBadge.y}
          accent={phaseAccent}
        />
        {clock && !outcome.ended && (
          <ClockDisplay
            clock={clock}
            localPlayerId={localPlayerId}
            x={layout.clockDisplay.x}
            y={layout.clockDisplay.y}
          />
        )}

        <Talon
          count={view.talonSize}
          trumpCard={view.trumpCard}
          x={layout.talon.x}
          y={layout.talon.y}
          {...(equippedCardBack && { backSpriteId: equippedCardBack })}
        />
        <Discard
          count={view.discardSize}
          x={layout.discard.x}
          y={layout.discard.y}
          {...(equippedCardBack && { backSpriteId: equippedCardBack })}
        />

        <Table
          slots={view.table}
          x={layout.table.x}
          y={layout.table.y}
          areaWidth={layout.table.areaWidth}
          trump={view.trump}
          {...(isMyDefense && !isResolving && { focusedAttackIndex: input.focusedAttackIndex })}
          {...(focusedTargetState && { focusedTargetState })}
        />

        <Hand
          cards={input.displayedHand}
          x={layout.hand.x}
          y={layout.hand.y}
          areaWidth={layout.hand.areaWidth}
          trump={view.trump}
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
        </div>

          <div style={bannerStripStyle}>
          <PlayerBanner
            displayName={localName}
            cardCount={localCardCount}
            role={localRole}
            isYou
            avatar={`/sprites/${equippedAvatar ?? 'av_kosmonavt'}.png`}
            frame={equippedBanner ?? 'bn_paper'}
          />
          {opponent && (
            <PlayerBanner
              displayName={opponentName}
              cardCount={opponentCardCount}
              role={opponentRole}
              avatar="/sprites/av_bear.png"
              frame="bn_brass"
            />
          )}
        </div>

        <HudPrompt text={promptText} tone={promptTone} />
        {profile && (
          <div style={badgeOverlayStyle}>
            <RankBadge coins={profile.coins} xp={profile.xp} size="small" />
          </div>
        )}
        <ActionStamp event={roundEvent ?? null} />
        <EndScreen outcome={outcome} localPlayerId={localPlayerId} onPlayAgain={onAction} />
      </div>
    </div>
  );
}

const badgeOverlayStyle = {
  position: 'absolute' as const,
  top: 12,
  right: 12,
  pointerEvents: 'none' as const,
};

const tableWrapperStyle = {
  position: 'absolute' as const,
  inset: 0,
  overflow: 'hidden' as const,
  // Wrapper itself is the felt — no black letterbox even on viewports that
  // don't share the design's 16:9 ratio. The scaled stage sits centered on
  // top of it, so the table appears to extend edge-to-edge.
  background:
    'radial-gradient(ellipse at 50% 45%, #2d4a35 0%, #1f3527 55%, #131410 100%), var(--bureau-100)',
  display: 'flex' as const,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

const stageStyle = {
  position: 'relative' as const,
  flex: '0 0 auto' as const,
  width: STAGE_WIDTH,
  height: STAGE_HEIGHT,
  // transformOrigin defaults to 'center center'; scale around the middle so
  // flexbox centers the visual without us doing any translate math.
  // `transform` is applied inline (depends on the live stage scale).
};

const feltStyle = {
  position: 'absolute' as const,
  inset: 0,
  pointerEvents: 'none' as const,
  // Soft fade ring tying the centered play-area into the surrounding felt.
  // Doesn't carry colour by itself — that comes from `tableWrapperStyle`.
  background:
    'radial-gradient(ellipse at 50% 45%, transparent 35%, rgba(12,13,10,0.45) 100%)',
};

const canvasLayerStyle = {
  position: 'absolute' as const,
  inset: 0,
};

const bannerStripStyle = {
  position: 'absolute' as const,
  top: 12,
  left: 0,
  right: 0,
  display: 'flex' as const,
  justifyContent: 'center' as const,
  gap: 16,
  zIndex: 6,
  pointerEvents: 'none' as const,
};

const grainStyle = {
  position: 'absolute' as const,
  inset: 0,
  pointerEvents: 'none' as const,
  opacity: 0.45,
  mixBlendMode: 'overlay' as const,
  backgroundImage:
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
  backgroundSize: '200px 200px',
};
