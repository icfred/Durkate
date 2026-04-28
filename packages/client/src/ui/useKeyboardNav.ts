import { useEffect } from 'react';

interface Options {
  /** Esc and Backspace fire this. Backspace is suppressed inside text inputs so typing is unaffected. */
  readonly onBack?: () => void;
  /** Override the default focusable selector. */
  readonly selector?: string;
  /** Element to focus on mount. Pass `'default'` to focus the first focusable in document order. */
  readonly autoFocus?: HTMLElement | null | 'default';
}

type Dir = 'left' | 'right' | 'up' | 'down';

const DEFAULT_SELECTOR =
  'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Spatial keyboard navigation for menu screens.
 *
 * - Arrow keys move focus to the visually-nearest focusable in that direction.
 *   Inside text inputs, only ArrowUp/ArrowDown navigate; ArrowLeft/ArrowRight
 *   pass through so the cursor moves normally.
 * - Esc fires `onBack`. Backspace fires `onBack` only when no text input is focused.
 * - On mount, focuses the first focusable (or `autoFocus` if provided).
 */
export function useKeyboardNav({ onBack, selector, autoFocus = null }: Options = {}) {
  useEffect(() => {
    const sel = selector ?? DEFAULT_SELECTOR;

    if (autoFocus !== null) {
      const target =
        autoFocus === 'default'
          ? document.querySelector<HTMLElement>(sel)
          : autoFocus;
      target?.focus();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;

      const active = document.activeElement as HTMLElement | null;
      const isTextInput =
        active?.tagName === 'INPUT' ||
        active?.tagName === 'TEXTAREA' ||
        (active?.isContentEditable ?? false);

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isTextInput)) {
        if (onBack) {
          e.preventDefault();
          onBack();
        }
        return;
      }

      const dir = arrowFromKey(e.key);
      if (!dir) return;
      if (isTextInput && (dir === 'left' || dir === 'right')) return;

      const all = Array.from(document.querySelectorAll<HTMLElement>(sel)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (all.length === 0) return;

      const current = active && all.includes(active) ? active : null;
      const next = pickNeighbor(current, all, dir);
      if (next && next !== current) {
        e.preventDefault();
        next.focus();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onBack, selector, autoFocus]);
}

const arrowFromKey = (k: string): Dir | null => {
  switch (k) {
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    default:
      return null;
  }
};

/**
 * Pick the visually-nearest focusable in the requested direction.
 *
 * Direction filter uses rect EDGES, not centers — a candidate must be
 * strictly past the source's edge (with a 2px tolerance) so that items in
 * the same row/column are excluded even when CSS transforms (e.g. a
 * focused tab's translateY) shift centers by a few pixels. Centers are
 * still used for the score so we prefer items roughly aligned with the
 * source on the cross axis.
 */
const pickNeighbor = (
  current: HTMLElement | null,
  all: HTMLElement[],
  dir: Dir,
): HTMLElement | null => {
  if (!current) return all[0] ?? null;
  const src = current.getBoundingClientRect();
  const srcCx = src.left + src.width / 2;
  const srcCy = src.top + src.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  const TOL = 2;

  for (const el of all) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let primary: number;
    let cross: number;
    switch (dir) {
      case 'left':
        if (r.right > src.left - TOL) continue;
        primary = src.left - r.right;
        cross = Math.abs(cy - srcCy);
        break;
      case 'right':
        if (r.left < src.right + TOL) continue;
        primary = r.left - src.right;
        cross = Math.abs(cy - srcCy);
        break;
      case 'up':
        if (r.bottom > src.top - TOL) continue;
        primary = src.top - r.bottom;
        cross = Math.abs(cx - srcCx);
        break;
      case 'down':
        if (r.top < src.bottom + TOL) continue;
        primary = r.top - src.bottom;
        cross = Math.abs(cx - srcCx);
        break;
    }
    // Heavily penalize off-axis distance so we prefer items roughly aligned
    // on the cross axis (same column for up/down, same row for left/right).
    const score = primary + cross * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
};
