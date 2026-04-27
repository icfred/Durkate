import { useCallback } from 'react';
import { playSfx, type SfxId } from './sfx';

/**
 * Returns a stable callback for triggering SFX. The bus is currently a no-op;
 * real audio is wired in M12 by replacing the bus implementation in `setSfxBus`.
 */
export const useSfx = (): ((id: SfxId) => void) =>
  useCallback((id: SfxId) => {
    playSfx(id);
  }, []);
