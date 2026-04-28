import { useState, type CSSProperties } from 'react';
import { playSfx, setSfxMuted, setSfxVolume, type SfxId } from './sfx';
import { scheduleLootboxRoulette } from './lootboxRoulette';

/**
 * Standalone sound-test page. Mounted by `main.tsx` when the URL hash is
 * `#sfx-test` so it bypasses auth + the rest of the app shell. Use this to
 * audition every voice in `webAudioBus` and tune mix levels.
 */

interface Group {
  readonly title: string;
  readonly note: string;
  readonly ids: readonly SfxId[];
}

const GROUPS: readonly Group[] = [
  {
    title: 'Cards',
    note: 'Played in the pixi table during a round.',
    ids: [
      'card-tick',
      'card-snap',
      'card-flip',
      'card-take',
      'card-pass',
      'card-illegal',
      'card-draw',
    ],
  },
  {
    title: 'UI',
    note: 'Buttons, hovers, tab switches in menus + table HUD.',
    ids: ['ui-click', 'ui-hover', 'ui-tab'],
  },
  {
    title: 'Phase',
    note: "Turn changes — your move vs opponent's.",
    ids: ['phase-yours', 'phase-theirs'],
  },
  {
    title: 'Round',
    note: 'Fires when the round resolves — clean defense or take.',
    ids: ['round-end-clean', 'round-end-take'],
  },
  {
    title: 'Match',
    note: 'Match starting + clock pressure pulse (re-fire per second).',
    ids: ['match-start', 'clock-low'],
  },
  {
    title: 'Game',
    note: 'End-of-match stamp + win/lose arpeggio.',
    ids: ['game-stamp', 'game-win', 'game-lose'],
  },
  {
    title: 'Lootbox',
    note: 'Open whoosh, decelerating roulette ticks, rarity reveal chime.',
    ids: [
      'lootbox-open',
      'lootbox-tick',
      'lootbox-reveal-common',
      'lootbox-reveal-rare',
      'lootbox-reveal-epic',
    ],
  },
  {
    title: 'Economy',
    note: 'Coin earnings toast + cosmetic equip ping.',
    ids: ['coin-chime', 'cosmetic-equip'],
  },
];

export function SfxTestPanel() {
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [lastPlayed, setLastPlayed] = useState<SfxId | null>(null);
  const [rouletteRunning, setRouletteRunning] = useState(false);

  const onPlay = (id: SfxId): void => {
    setLastPlayed(id);
    playSfx(id);
  };

  const onPlayRoulette = (rarity: 'common' | 'rare' | 'epic'): void => {
    if (rouletteRunning) return;
    setRouletteRunning(true);
    const duration = 4.2;
    scheduleLootboxRoulette(duration, 32, rarity);
    setLastPlayed('lootbox-tick');
    // Re-enable the demo button shortly after the reveal lands.
    window.setTimeout(() => {
      setRouletteRunning(false);
    }, (duration + 0.6) * 1000);
  };

  const onToggleMute = (): void => {
    const next = !muted;
    setMuted(next);
    setSfxMuted(next);
  };

  const onVolume = (next: number): void => {
    setVolume(next);
    setSfxVolume(next);
  };

  return (
    <div style={pageStyle}>
      <header style={headerStyle}>
        <span style={brandStyle}>DURAK · SFX TEST</span>
        <span style={spacerStyle} />
        <a href="#" style={linkStyle}>
          back to app
        </a>
      </header>

      <div style={controlsStyle}>
        <label style={controlLabelStyle}>
          <span>Master volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => {
              onVolume(Number(e.target.value));
            }}
            style={sliderStyle}
          />
          <span style={volReadoutStyle}>{Math.round(volume * 100)}%</span>
        </label>
        <button
          type="button"
          onClick={onToggleMute}
          style={{
            ...muteButtonStyle,
            background: muted ? 'var(--stamp-red)' : 'var(--paper-90)',
            color: muted ? 'var(--paper-100)' : 'var(--ink-100)',
            borderColor: muted ? 'var(--stamp-red-dark)' : 'var(--ink-100)',
          }}
        >
          {muted ? 'MUTED' : 'AUDIBLE'}
        </button>
        <span style={hintStyle}>
          press <kbd style={kbdStyle}>M</kbd> anywhere to toggle globally
        </span>
      </div>

      <main style={mainStyle}>
        <section style={groupStyle}>
          <h2 style={groupTitleStyle}>Lootbox roulette</h2>
          <p style={groupNoteStyle}>
            CS:GO-style decelerating tick sequence + rarity reveal at the end.
            Pre-scheduled via <code>scheduleSfx</code> for sample-accurate
            timing.
          </p>
          <div style={buttonRowStyle}>
            {(['common', 'rare', 'epic'] as const).map((r) => (
              <button
                key={r}
                type="button"
                disabled={rouletteRunning}
                onClick={() => {
                  onPlayRoulette(r);
                }}
                style={{
                  ...voiceButtonStyle,
                  opacity: rouletteRunning ? 0.4 : 1,
                  cursor: rouletteRunning ? 'default' : 'pointer',
                }}
              >
                roulette → {r}
              </button>
            ))}
          </div>
        </section>
        {GROUPS.map((group) => (
          <section key={group.title} style={groupStyle}>
            <h2 style={groupTitleStyle}>{group.title}</h2>
            <p style={groupNoteStyle}>{group.note}</p>
            <div style={buttonRowStyle}>
              {group.ids.map((id) => {
                const recent = lastPlayed === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onPlay(id);
                    }}
                    style={{
                      ...voiceButtonStyle,
                      borderColor: recent ? 'var(--ochre)' : 'var(--ink-100)',
                      boxShadow: recent
                        ? '2px 2px 0 var(--ochre-dark)'
                        : '2px 2px 0 var(--ink-100)',
                    }}
                  >
                    {id}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      <footer style={footerStyle}>
        last played:{' '}
        <span style={lastPlayedStyle}>{lastPlayed ?? '—'}</span>
      </footer>
    </div>
  );
}

const pageStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'var(--bg)',
  color: 'var(--fg1)',
  display: 'flex',
  flexDirection: 'column',
  fontFamily: 'var(--font-typewriter)',
  overflow: 'auto',
};

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '10px 18px',
  background: 'var(--bureau-100)',
  borderBottom: '1px solid var(--bureau-60)',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  color: 'var(--fg2)',
  textTransform: 'uppercase',
};

const brandStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 18,
  letterSpacing: 'var(--ls-stamp)',
  color: 'var(--ochre)',
};

const spacerStyle: CSSProperties = { flex: 1 };

const linkStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  color: 'var(--fg2)',
  textDecoration: 'none',
  letterSpacing: 'var(--ls-mono)',
  border: '1px solid var(--bureau-60)',
  padding: '6px 10px',
};

const controlsStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 18,
  padding: '14px 18px',
  background: 'var(--paper-90)',
  borderBottom: '1px solid var(--ink-100)',
  flexWrap: 'wrap',
};

const controlLabelStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--ink-90)',
};

const sliderStyle: CSSProperties = {
  width: 220,
  accentColor: 'var(--ochre)',
};

const volReadoutStyle: CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  fontSize: 14,
  color: 'var(--ink-100)',
  minWidth: 42,
  textAlign: 'right',
};

const muteButtonStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 12,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  padding: '6px 14px',
  border: '1px solid',
  cursor: 'pointer',
};

const hintStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  color: 'var(--ink-70)',
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
};

const kbdStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  background: 'var(--bureau-100)',
  border: '1px solid var(--bureau-60)',
  padding: '1px 6px',
  margin: '0 2px',
};

const mainStyle: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: 18,
  padding: '20px 18px 36px',
  maxWidth: 880,
  width: '100%',
  margin: '0 auto',
};

const groupStyle: CSSProperties = {
  background: 'var(--paper-90)',
  color: 'var(--ink-90)',
  border: '1px solid var(--ink-100)',
  boxShadow: 'var(--sh-paper)',
  padding: '18px 20px 20px',
};

const groupTitleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 18,
  letterSpacing: 'var(--ls-display)',
  textTransform: 'uppercase',
  color: 'var(--ink-100)',
};

const groupNoteStyle: CSSProperties = {
  margin: '4px 0 14px',
  fontFamily: 'var(--font-typewriter)',
  fontSize: 13,
  color: 'var(--ink-70)',
  lineHeight: 'var(--lh-body)',
};

const buttonRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
};

const voiceButtonStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'lowercase',
  padding: '8px 14px',
  background: 'var(--paper-100)',
  color: 'var(--ink-100)',
  border: '1px solid',
  cursor: 'pointer',
  transition: 'transform var(--d-fast) var(--ease-snap)',
};

const footerStyle: CSSProperties = {
  padding: '12px 18px',
  borderTop: '1px solid var(--bureau-60)',
  background: 'var(--bureau-100)',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  color: 'var(--fg2)',
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
};

const lastPlayedStyle: CSSProperties = {
  color: 'var(--ochre)',
  fontWeight: 700,
};
