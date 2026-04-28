import { useEffect, useRef, useState } from 'react';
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
import { AvatarSparkles } from '../ui/AvatarEffects';
import { useUserProfile } from '../auth/useUserProfile';
import { findCosmetic, cosmeticsByCategory } from '@durak/shared';
import { useMemo } from 'react';
import { theme } from '../theme';

const SORT_LABEL = {
  rank: 'sorted by rank',
  suit: 'sorted by suit',
  draw: 'sort: draw order',
} as const;

/** Stable hash of a player id for deterministic bot-cosmetic picks per match. */
const hashId = (id: string): number => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return Math.abs(h);
};

interface BotCosmetics {
  readonly avatar: string;
  readonly background: string;
  readonly cardBack: string;
  readonly cardFace: string;
  readonly avatarRarity: 'common' | 'rare' | 'epic';
}

/**
 * Pick stable random cosmetics for a bot opponent. Each match gets a fresh
 * roll because the seed mixes in `Math.random()` at game-start (passed in
 * as `pid` augmented with a per-match nonce in GameTable). Rolls 60/30/10
 * common/rare/epic for variety so the user sees the sparkle effect
 * occasionally. Filters the bot's cardBack and cardFace pool to exclude the
 * local player's choices so the cosmetics actually read as different in
 * play.
 */
interface BotCosmeticsInput {
  readonly localCardBack?: string;
  readonly localCardFace?: string;
}

const randomBotCosmetics = (pid: string, input: BotCosmeticsInput = {}): BotCosmetics => {
  const seed = hashId(pid);
  const r = (seed % 100) / 100;
  const targetRarity: 'common' | 'rare' | 'epic' =
    r < 0.6 ? 'common' : r < 0.9 ? 'rare' : 'epic';
  const avatars = cosmeticsByCategory('avatar').filter((c) => c.rarity === targetRarity);
  const av = avatars[Math.floor((seed >> 8) % avatars.length)] ?? avatars[0]!;
  const allBacks = cosmeticsByCategory('cardBack');
  const cardBacks = allBacks.filter((c) => c.id !== input.localCardBack);
  const cbPool = cardBacks.length > 0 ? cardBacks : allBacks;
  const cb = cbPool[Math.floor(((seed >> 4) >>> 0) % cbPool.length)] ?? cbPool[0]!;
  const allFaces = cosmeticsByCategory('cardFace');
  const cardFaces = allFaces.filter((c) => c.id !== input.localCardFace);
  const cfPool = cardFaces.length > 0 ? cardFaces : allFaces;
  const cf = cfPool[Math.floor(((seed >> 12) >>> 0) % cfPool.length)] ?? cfPool[0]!;
  return {
    avatar: av.id,
    background: `bg_${targetRarity}`,
    cardBack: cb.id,
    cardFace: cf.id,
    avatarRarity: av.rarity,
  };
};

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
  const equippedBackground = profile?.equippedCosmetics.background;
  const equippedCardBack = profile?.equippedCosmetics.cardBack;
  const equippedCardFace = profile?.equippedCosmetics.cardFace;

  // Per-match bot cosmetics — keyed by opponent id + game seed so the bot
  // gets a fresh outfit (avatar, background, card back, card front) every
  // match while staying stable within a match.
  const botCosmetics = useMemo(
    () =>
      opponent
        ? randomBotCosmetics(`${opponent.id}-${state.seed.toString()}`, {
            ...(equippedCardBack && { localCardBack: equippedCardBack }),
            ...(equippedCardFace && { localCardFace: equippedCardFace }),
          })
        : null,
    [opponent, state.seed, equippedCardBack, equippedCardFace],
  );

  // Per-owner card cosmetic lookup. Local player's cards use profile
  // cosmetics; the opponent's use the bot's randomly-rolled set. The
  // attacker / defender for the active round determines which cosmetics
  // apply to attack / defense cards on the table.
  const localCardBack = equippedCardBack ?? 'cb_geometric';
  const localCardFace = equippedCardFace ?? 'cf_ivory';
  const botCardBack = botCosmetics?.cardBack ?? 'cb_geometric';
  const botCardFace = botCosmetics?.cardFace ?? 'cf_ivory';

  const cardBackFor = (pid: string): string =>
    pid === localPlayerId ? localCardBack : botCardBack;
  const cardFaceFor = (pid: string): string =>
    pid === localPlayerId ? localCardFace : botCardFace;

  const attackerFront = cardFaceFor(state.attackerId);
  const defenderFront = cardFaceFor(state.defenderId);
  const attackerBack = cardBackFor(state.attackerId);
  const defenderBack = cardBackFor(state.defenderId);
  const opponentBack = opponent ? cardBackFor(opponent.id) : localCardBack;

  // Snapshot the table cards visible just before a resolution starts so we
  // can render them flying out (to bita / picked up) during isResolving —
  // by the time `roundEvent` fires, view.table is already empty.
  const prevTableRef = useRef<typeof view.table>(view.table);
  if (!isResolving) prevTableRef.current = view.table;
  const flightSlots = prevTableRef.current;

  // Stage-coord targets for the flight overlay. Bita → discard pile;
  // local-take → local hand; opponent-take → that opponent's banner avatar.
  // The avatar position math assumes the 1v1 banner-strip layout (two 240×72
  // banners centered with a 16px gap). For 6P FFA we'll need a per-opponent
  // avatar position map; revisit then.
  const bannerAvatarStage = (slot: 'local' | 'opponent'): { x: number; y: number } => {
    const BANNER_W = 240;
    const BANNER_GAP = 16;
    const stripContent = BANNER_W * 2 + BANNER_GAP;
    const stripLeft = (STAGE_WIDTH - stripContent) / 2;
    const left = slot === 'local' ? stripLeft : stripLeft + BANNER_W + BANNER_GAP;
    // Avatar frame is 72×72 anchored at the start of the banner; bannerStrip
    // sits at top:12 in the stage div.
    return { x: left + 36, y: 12 + 36 };
  };

  const flight =
    isResolving && roundEvent && flightSlots.length > 0
      ? roundEvent.type === 'bita'
        ? {
            slots: flightSlots,
            targetX: layout.discard.x + theme.card.width / 2,
            targetY: layout.discard.y + theme.card.height / 2,
            key: roundEvent.key,
          }
        : {
            slots: flightSlots,
            ...(state.defenderId === localPlayerId
              ? {
                  // Local take keeps the existing animation: cards drop to
                  // the hand area.
                  targetX: layout.hand.x + layout.hand.areaWidth / 2,
                  targetY: layout.hand.y + theme.card.height / 2,
                }
              : (() => {
                  const av = bannerAvatarStage('opponent');
                  return { targetX: av.x, targetY: av.y };
                })()),
            key: roundEvent.key,
          }
      : null;

  // Show TF2-style sparkle overlay on rare/epic avatars as a PoC for unusuals.
  const localAvatarRarity = findCosmetic(equippedAvatar ?? '')?.rarity;
  const showLocalSparkles = localAvatarRarity === 'rare' || localAvatarRarity === 'epic';
  const showBotSparkles =
    botCosmetics && (botCosmetics.avatarRarity === 'rare' || botCosmetics.avatarRarity === 'epic');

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
          backSpriteIds={[localCardBack, botCardBack]}
          frontSpriteId={localCardFace}
        />
        <Discard
          count={view.discardSize}
          x={layout.discard.x}
          y={layout.discard.y}
          backSpriteIds={[localCardBack, botCardBack]}
        />

        <Table
          slots={view.table}
          x={layout.table.x}
          y={layout.table.y}
          areaWidth={layout.table.areaWidth}
          trump={view.trump}
          attackerFrontSpriteId={attackerFront}
          defenderFrontSpriteId={defenderFront}
          attackerBackSpriteId={attackerBack}
          defenderBackSpriteId={defenderBack}
          {...(isMyDefense && !isResolving && { focusedAttackIndex: input.focusedAttackIndex })}
          {...(focusedTargetState && { focusedTargetState })}
          {...(flight && { flight })}
        />

        <Hand
          cards={input.displayedHand}
          x={layout.hand.x}
          y={layout.hand.y}
          areaWidth={layout.hand.areaWidth}
          trump={view.trump}
          frontSpriteId={localCardFace}
          talonOrigin={layout.talon}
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
            avatar={`/sprites/${equippedAvatar ?? 'av_peasant'}.png`}
            background={equippedBackground ?? 'bg_common'}
            {...(showLocalSparkles && { avatarOverlay: <AvatarSparkles /> })}
          />
          {opponent && botCosmetics && (
            <PlayerBanner
              displayName={opponentName}
              cardCount={opponentCardCount}
              role={opponentRole}
              avatar={`/sprites/${botCosmetics.avatar}.png`}
              background={botCosmetics.background}
              {...(showBotSparkles && { avatarOverlay: <AvatarSparkles /> })}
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
