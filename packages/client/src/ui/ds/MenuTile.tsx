import { forwardRef, type ReactNode } from 'react';
import './MenuTile.css';

export type MenuTileTone = 'red' | 'ochre' | 'teal' | 'paper' | 'bureau';

interface MenuTileProps {
  readonly tone: MenuTileTone;
  /** 2–3 chars rendered as a stamp on the left side of the row. */
  readonly badge: string;
  readonly title: string;
  readonly subtitle: ReactNode;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly autoFocus?: boolean;
  /** Render a small ribbon in the top-right (e.g. "LAST PLAYED"). */
  readonly activeMark?: string;
  /** Right-side metadata slot rendered before the chevron. */
  readonly trailing?: ReactNode;
}

/**
 * Wide hub-menu row. Buttons, so they're keyboard-focusable + clickable for
 * free. Tone colors the left badge; the body stays paper. Focus state pops
 * the tile (scale + shadow + chevron slide-in + brighter badge).
 */
export const MenuTile = forwardRef<HTMLButtonElement, MenuTileProps>(function MenuTile(
  { tone, badge, title, subtitle, onClick, disabled = false, autoFocus, activeMark, trailing },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      data-tone={tone}
      className="ds-menu-tile"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      autoFocus={autoFocus}
    >
      <div className="ds-menu-tile__badge">{badge}</div>
      <div className="ds-menu-tile__text">
        <div className="ds-menu-tile__title">{title}</div>
        <div className="ds-menu-tile__subtitle">{subtitle}</div>
      </div>
      {trailing && <div className="ds-menu-tile__trailing">{trailing}</div>}
      <div className="ds-menu-tile__chevron" aria-hidden>
        ›
      </div>
      {activeMark && <div className="ds-menu-tile__active-mark">{activeMark}</div>}
    </button>
  );
});
