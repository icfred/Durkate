import { useEffect } from 'react';
import { playSfx, setSfxMuted } from './sfx';

const STORAGE_KEY = 'durak.sfxMuted';

const readPersisted = (): boolean => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const writePersisted = (muted: boolean): void => {
  try {
    if (typeof localStorage === 'undefined') return;
    if (muted) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage may be blocked */
  }
};

/**
 * Listens for `M` to toggle SFX globally. Persisted across reloads. Plays a
 * small confirmation tick when un-muting so the user gets audible feedback
 * that audio is back on.
 */
export const useGlobalMuteShortcut = (): void => {
  useEffect(() => {
    let muted = readPersisted();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'm' && e.key !== 'M') return;
      // Don't intercept while the user is typing in a form field.
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      muted = !muted;
      setSfxMuted(muted);
      writePersisted(muted);
      if (!muted) playSfx('ui-click');
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);
};
