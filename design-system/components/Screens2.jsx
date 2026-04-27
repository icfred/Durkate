/* global React, Button, Kbd, Stamp, Pill, RankBadge, PlayingCard, TopBar, BottomKeyHints, Dossier, Panel */
const { useState, useEffect } = React;

// ============== TABLE ==============
function TableScreen({ onEnd, onLeave }) {
  // Cosmetic state — selected card index in own hand, attack/defense pairs on table.
  const [selected, setSelected] = useState(2);

  const myHand = [
    { rank: '6', suit: '♠' }, { rank: '8', suit: '♥' }, { rank: 'J', suit: '♦' },
    { rank: 'Q', suit: '♣' }, { rank: 'K', suit: '♥' }, { rank: 'A', suit: '♠' },
  ];
  // 4 attack/defence pairs in play (defended)
  const tablePairs = [
    { atk: { rank: '7', suit: '♣' }, def: { rank: '9', suit: '♣' } },
    { atk: { rank: '10', suit: '♥' }, def: { rank: 'J', suit: '♥' } },
    { atk: { rank: '6', suit: '♦' }, def: null },   // pending defence
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, background: 'var(--felt-90)', overflow: 'hidden' }}>
      {/* Vignette */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.55) 100%)' }} />
      {/* Scanlines */}
      <div className="tex-scanlines" style={{ position: 'absolute', inset: 0 }} />

      {/* Opponent hand (top) */}
      <div style={{ position: 'absolute', top: 60, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: -22 }}>
        <div style={{ display: 'flex' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ marginLeft: i === 0 ? 0 : -28, transform: `rotate(${(i - 2.5) * 3}deg) translateY(${Math.abs(i - 2.5) * 3}px)` }}>
              <PlayingCard faceDown size="md" />
            </div>
          ))}
        </div>
      </div>
      {/* Opponent label */}
      <div style={{ position: 'absolute', top: 56, left: 60, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, letterSpacing: '0.18em', color: 'var(--paper-90)' }}>IVANOV_QQ</div>
        <Pill tone="away">THINKING · 0:14</Pill>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--paper-80)', letterSpacing: '0.06em' }}>RANK V · 6 CARDS</div>
      </div>

      {/* Deck + kozyr (left center) */}
      <div style={{ position: 'absolute', left: 60, top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: -16 }}>
        <div style={{ position: 'relative', width: 72, height: 102 }}>
          {/* Trump card laid sideways under deck */}
          <div style={{ position: 'absolute', left: -28, top: 14, transform: 'rotate(90deg)' }}>
            <PlayingCard rank="7" suit="♦" kozyr size="md" />
          </div>
          {/* Deck stack */}
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{ position: 'absolute', left: i * 1.5, top: i * 1.5 }}>
              <PlayingCard faceDown size="md" />
            </div>
          ))}
        </div>
        <div style={{ marginLeft: 80, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--paper-80)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          DECK · 14 LEFT<br/>
          <span style={{ color: 'var(--ochre-light)' }}>KOZYR · 7♦</span>
        </div>
      </div>

      {/* Bita (discard) — right center */}
      <div style={{ position: 'absolute', right: 60, top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--paper-80)', letterSpacing: '0.08em', textTransform: 'uppercase', textAlign: 'right' }}>
          BITA<br/><span style={{ fontFamily: 'var(--font-pixel)', fontSize: 28, color: 'var(--paper-90)' }}>22</span>
        </div>
        <div style={{ position: 'relative', width: 72, height: 102, opacity: 0.85 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ position: 'absolute', left: i * 2, top: i * 2, transform: `rotate(${(i - 1) * 8}deg)` }}>
              <PlayingCard faceDown size="md" />
            </div>
          ))}
        </div>
      </div>

      {/* Center play area — attack/defense pairs */}
      <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        display: 'flex', gap: 14 }}>
        {tablePairs.map((pair, i) => (
          <div key={i} style={{ position: 'relative', width: 72, height: 130 }}>
            <div style={{ position: 'absolute', top: 0, left: 0 }}><PlayingCard rank={pair.atk.rank} suit={pair.atk.suit} size="md" /></div>
            {pair.def && (
              <div style={{ position: 'absolute', top: 24, left: 18, transform: 'rotate(12deg)' }}>
                <PlayingCard rank={pair.def.rank} suit={pair.def.suit} size="md" />
              </div>
            )}
            {!pair.def && (
              <div style={{ position: 'absolute', top: 110, left: 0, right: 0, textAlign: 'center',
                fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em', color: 'var(--ochre-light)', textTransform: 'uppercase' }}>
                BEAT IT
              </div>
            )}
          </div>
        ))}
      </div>

      {/* My hand (bottom) */}
      <div style={{ position: 'absolute', bottom: 64, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div style={{ display: 'flex' }}>
          {myHand.map((c, i) => {
            const isSel = i === selected;
            return (
              <div key={i}
                onClick={() => setSelected(i)}
                style={{ marginLeft: i === 0 ? 0 : -22, transform: `translateY(${isSel ? -22 : 0}px) rotate(${(i - (myHand.length - 1) / 2) * 3}deg)`,
                  transition: 'transform 140ms cubic-bezier(.4,0,.2,1)', cursor: 'pointer',
                  filter: isSel ? 'drop-shadow(0 0 0 var(--ochre)) drop-shadow(0 6px 0 rgba(0,0,0,0.5))' : 'none' }}>
                <PlayingCard rank={c.rank} suit={c.suit} size="lg"
                  style={isSel ? { boxShadow: '0 0 0 2px var(--ochre), 4px 4px 0 rgba(0,0,0,0.5)' } : undefined} />
              </div>
            );
          })}
        </div>
      </div>

      {/* My action bar */}
      <div style={{ position: 'absolute', bottom: 200, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: 12 }}>
        <Button kind="primary" hotkey="↵" onClick={onEnd}>PLAY {myHand[selected].rank}{myHand[selected].suit}</Button>
        <Button kind="warning" hotkey="B">BERU</Button>
        <Button kind="secondary" hotkey="O">OTBOY</Button>
      </div>

      {/* Top bar with override (slim, on felt) */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 40,
        background: 'rgba(12,13,10,0.85)', borderBottom: '1px solid var(--bureau-60)',
        display: 'flex', alignItems: 'center', padding: '0 18px', gap: 18,
        fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase',
        color: 'var(--fg2)', zIndex: 10 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: 'var(--stamp-red)', letterSpacing: '0.18em' }}>MATCH №4471</span>
        <span style={{ color: 'var(--fg3)' }}>RANKED · PODKIDNOY</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 22, color: 'var(--ochre-light)', letterSpacing: 0 }}>12:04</span>
        <Button kind="ghost" onClick={onLeave} style={{ fontSize: 10, padding: '4px 10px' }}>LEAVE</Button>
      </div>

      <BottomKeyHints hints={[
        { k: '←→', label: 'SELECT' }, { k: '↵', label: 'PLAY' }, { k: 'B', label: 'BERU' }, { k: 'O', label: 'OTBOY' }, { k: '/', label: 'CHAT' }, { k: 'ESC', label: 'LEAVE' },
      ]} />
    </div>
  );
}

// ============== END SCREEN ==============
function EndScreen({ won, onContinue }) {
  const [stamped, setStamped] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setStamped(true), 250);
    return () => clearTimeout(t);
  }, []);
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(12,13,10,0.9)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
      <div className="tex-grain" style={{ position: 'absolute', inset: 0 }} />
      <div style={{ fontFamily: 'var(--font-typewriter)', fontSize: 18, color: 'var(--fg3)', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
        {won ? 'GLORY TO THE VICTOR' : 'FOOL HOLDS THE CARDS'}
      </div>
      <div style={{
        transform: stamped ? 'scale(1) rotate(-6deg)' : 'scale(1.6) rotate(-6deg)',
        opacity: stamped ? 1 : 0,
        transition: 'transform 180ms cubic-bezier(.2,.9,.15,1), opacity 180ms',
      }}>
        <Stamp size={120} color={won ? 'green' : 'red'} rotate={-6}>
          {won ? 'VICTOR' : 'DURAK'}
        </Stamp>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: won ? 'var(--approve-green-light)' : 'var(--stamp-red-light)', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
        RANK ADJUSTMENT · {won ? '+18' : '−14'} KP
      </div>
      <Dossier title="MATCH REPORT" id="№ 4471" style={{ width: 460 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontFamily: 'var(--font-mono)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          <div><div style={{ color: 'var(--ink-70)' }}>OPPONENT</div><div style={{ color: 'var(--ink-90)', fontSize: 14 }}>IVANOV_QQ</div></div>
          <div><div style={{ color: 'var(--ink-70)' }}>VARIANT</div><div style={{ color: 'var(--ink-90)', fontSize: 14 }}>PODKIDNOY</div></div>
          <div><div style={{ color: 'var(--ink-70)' }}>DURATION</div><div style={{ color: 'var(--ink-90)', fontSize: 14 }}>14 : 22</div></div>
          <div><div style={{ color: 'var(--ink-70)' }}>ROUNDS</div><div style={{ color: 'var(--ink-90)', fontSize: 14 }}>23</div></div>
        </div>
      </Dossier>
      <div style={{ display: 'flex', gap: 12 }}>
        <Button kind="primary" hotkey="↵" onClick={onContinue}>RETURN TO LOBBY</Button>
        <Button kind="secondary" hotkey="R">REQUEUE</Button>
      </div>
    </div>
  );
}

Object.assign(window, { TableScreen, EndScreen });
