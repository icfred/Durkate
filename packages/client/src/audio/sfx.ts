/**
 * Sound effect IDs. Procedurally synthesized by `webAudioBus.ts`.
 *
 * Naming: lowercase-kebab-case, namespaced by category
 * (card-/ui-/round-/game-/lootbox-/phase-/match-/clock-/coin-/cosmetic-).
 */
export type SfxId =
  | 'card-tick'
  | 'card-snap'
  | 'card-flip'
  | 'card-take'
  | 'card-pass'
  | 'card-illegal'
  | 'card-draw'
  | 'ui-click'
  | 'ui-hover'
  | 'ui-tab'
  | 'phase-yours'
  | 'phase-theirs'
  | 'round-end-clean'
  | 'round-end-take'
  | 'match-start'
  | 'clock-low'
  | 'game-stamp'
  | 'game-win'
  | 'game-lose'
  | 'lootbox-open'
  | 'lootbox-tick'
  | 'lootbox-reveal-common'
  | 'lootbox-reveal-rare'
  | 'lootbox-reveal-epic'
  | 'coin-chime'
  | 'cosmetic-equip';

export interface SfxBus {
  readonly play: (id: SfxId) => void;
  /**
   * Schedule a voice at a sample-accurate offset (seconds) from "now".
   * Use for tight rhythmic sequences (e.g. the lootbox roulette ticks)
   * where setTimeout/RAF jitter is audible. Multiple `schedule` calls
   * within the same frame are independent — pre-schedule the whole
   * sequence in one synchronous burst.
   */
  readonly schedule: (id: SfxId, offsetSeconds: number) => void;
  readonly setMuted: (muted: boolean) => void;
  readonly setVolume: (volume: number) => void;
}

const noopBus: SfxBus = {
  play: () => {
    /* no-op */
  },
  schedule: () => {
    /* no-op */
  },
  setMuted: () => {
    /* no-op */
  },
  setVolume: () => {
    /* no-op */
  },
};

let activeBus: SfxBus = noopBus;

export const setSfxBus = (bus: SfxBus): void => {
  activeBus = bus;
};

export const playSfx = (id: SfxId): void => {
  activeBus.play(id);
};

export const scheduleSfx = (id: SfxId, offsetSeconds: number): void => {
  activeBus.schedule(id, offsetSeconds);
};

export const setSfxMuted = (muted: boolean): void => {
  activeBus.setMuted(muted);
};

export const setSfxVolume = (volume: number): void => {
  activeBus.setVolume(volume);
};
