import { scheduleSfx, type SfxId } from './sfx';

/**
 * CS:GO-style lootbox-opening roulette helpers. The visual roulette and
 * the audio ticks must share the same easing curve so they stay in sync
 * — `rouletteEase` is that curve, `computeRouletteTicks` is the tick
 * schedule menus can pre-schedule against the bus.
 */

export type LootboxRarity = 'common' | 'rare' | 'epic';

/**
 * easeOutQuint — strong deceleration that starts fast and crawls into
 * the final slot. Domain and range are both [0, 1]. Use the same curve
 * to drive the roulette strip's scroll position so visual + audio stay
 * locked.
 */
export const rouletteEase = (t: number): number => 1 - Math.pow(1 - t, 5);

/**
 * Tick schedule (offsets in seconds from "now") for a roulette of the
 * given duration and count. Tick i is placed at `duration *
 * rouletteEase(i / count)`, so dense early bursts spread out as the
 * roulette decelerates.
 */
export const computeRouletteTicks = (
  durationSeconds: number,
  tickCount: number,
): number[] => {
  const out: number[] = [];
  for (let i = 1; i <= tickCount; i++) {
    out.push(durationSeconds * rouletteEase(i / tickCount));
  }
  return out;
};

/**
 * Pre-schedule the full roulette sequence: every tick at sample-accurate
 * offsets via `scheduleSfx`, then the rarity-tier reveal chime at the
 * end. Returns the schedule so the visual animation can drive its
 * cursor / scroll position off the same numbers.
 *
 * Call once at the moment the roulette starts. The bus uses
 * `AudioContext.currentTime` baselines internally, so timing is
 * independent of `setTimeout` / `requestAnimationFrame` jitter.
 */
export const scheduleLootboxRoulette = (
  durationSeconds: number,
  tickCount: number,
  finalRarity: LootboxRarity,
): { tickOffsets: readonly number[]; revealOffset: number } => {
  const ticks = computeRouletteTicks(durationSeconds, tickCount);
  for (const offset of ticks) scheduleSfx('lootbox-tick', offset);
  const revealId: SfxId =
    finalRarity === 'epic'
      ? 'lootbox-reveal-epic'
      : finalRarity === 'rare'
        ? 'lootbox-reveal-rare'
        : 'lootbox-reveal-common';
  scheduleSfx(revealId, durationSeconds);
  return { tickOffsets: ticks, revealOffset: durationSeconds };
};
