/**
 * Sound effect IDs. Map to actual audio files in M12; until then, the bus is a no-op.
 *
 * Naming: lowercase-kebab-case, namespaced by category (card-/ui-/round-/game-).
 */
export type SfxId =
  | 'card-tick'
  | 'card-snap'
  | 'card-flip'
  | 'card-take'
  | 'card-pass'
  | 'ui-click'
  | 'ui-hover'
  | 'round-end-clean'
  | 'round-end-take'
  | 'game-stamp'
  | 'game-win'
  | 'game-lose';

export interface SfxBus {
  readonly play: (id: SfxId) => void;
  readonly setMuted: (muted: boolean) => void;
  readonly setVolume: (volume: number) => void;
}

const noopBus: SfxBus = {
  play: () => {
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

export const setSfxMuted = (muted: boolean): void => {
  activeBus.setMuted(muted);
};

export const setSfxVolume = (volume: number): void => {
  activeBus.setVolume(volume);
};
