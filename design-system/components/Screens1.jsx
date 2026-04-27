/* global React, Button, Kbd, Stamp, Pill, RankBadge, PlayingCard, TopBar, BottomKeyHints, Dossier, Panel */
const { useState, useEffect, useRef } = React;

// ============== LOGIN ==============
function LoginScreen({ onLogin }) {
  const [handle, setHandle] = useState('PETROV_84');
  const ref = useRef(null);
  useEffect(() => { ref.current && ref.current.focus(); }, []);
  const submit = () => onLogin(handle.trim() || 'GUEST');
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 32 }}>
      <img src="../../assets/logo/durak-seal.svg" width="160" alt="" style={{ filter: 'drop-shadow(2px 2px 0 rgba(0,0,0,0.6))' }} />
      <Dossier title="Papers, Please" id="FORM 12-A" style={{ width: 420 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-70)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>HANDLE</div>
        <input ref={ref}
          value={handle}
          onChange={e => setHandle(e.target.value.toUpperCase().slice(0, 16))}
          onKeyDown={e => e.key === 'Enter' && submit()}
          style={{
            width: '100%', boxSizing: 'border-box',
            fontFamily: 'var(--font-typewriter)', fontSize: 22, letterSpacing: '0.04em',
            background: 'var(--paper-100)', color: 'var(--ink-90)',
            border: '1px solid var(--ink-100)', borderBottomWidth: 2,
            padding: '8px 12px', outline: 'none', borderRadius: 'var(--r-2)',
          }} />
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-70)', letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: 6 }}>
          3–16 CHARS · UNIQUE PER SESSION
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
          <Button kind="primary" hotkey="↵" onClick={submit}>PROCEED</Button>
        </div>
      </Dossier>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--fg3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        F2P · PEER-TO-PEER · NO ACCOUNT REQUIRED
      </div>
    </div>
  );
}

// ============== LOBBY ==============
function LobbyScreen({ onPlay, handle }) {
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '60px 60px 56px', display: 'grid',
      gridTemplateColumns: '1.4fr 1fr', gap: 24, alignContent: 'start' }}>
      {/* Left — main play */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--fg3)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          DURAK · LOBBY · {handle}
        </div>
        <div className="t-h1" style={{ color: 'var(--fg1)' }}>QUEUE FOR A MATCH</div>

        <Panel title="RANKED · PODKIDNOY" style={{ background: 'var(--bureau-80)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-typewriter)', fontSize: 15, color: 'var(--fg2)', lineHeight: 1.45 }}>
                The standard variant. Six-card deal, 36-card deck, attackers may pile on. Ranked KP awarded on win.
              </div>
              <div style={{ marginTop: 10, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--fg3)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                EST. WAIT 0:14 · 12 PLAYERS QUEUED
              </div>
            </div>
            <Button kind="primary" hotkey="↵" onClick={() => onPlay('ranked')}>READY UP</Button>
          </div>
        </Panel>

        <Panel title="CASUAL · PEREVODNOY" style={{ background: 'var(--bureau-80)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-typewriter)', fontSize: 15, color: 'var(--fg2)', lineHeight: 1.45 }}>
                Pass variant. Defender may deflect with a same-rank card. No KP. Forgiving.
              </div>
              <div style={{ marginTop: 10, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--fg3)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                EST. WAIT 0:32 · 4 PLAYERS QUEUED
              </div>
            </div>
            <Button kind="secondary" hotkey="C" onClick={() => onPlay('casual')}>QUEUE</Button>
          </div>
        </Panel>

        <Panel title="PRIVATE TABLE" style={{ background: 'var(--bureau-80)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input placeholder="ROOM CODE"
              style={{
                fontFamily: 'var(--font-mono)', fontSize: 16, letterSpacing: '0.16em',
                background: 'var(--bureau-100)', color: 'var(--fg1)',
                border: '1px solid var(--bureau-50)', padding: '8px 12px',
                borderRadius: 'var(--r-2)', outline: 'none', flex: 1, textTransform: 'uppercase',
              }} />
            <Button kind="ghost">JOIN</Button>
            <Button kind="ghost">CREATE</Button>
          </div>
        </Panel>
      </div>

      {/* Right — dossier sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Dossier title="Dossier" id="ID 84-PE-7421">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, fontSize: 14 }}>
            <div><div style={{ color: 'var(--ink-70)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase' }}>RANK</div><div style={{ fontFamily: 'var(--font-pixel)', fontSize: 36, lineHeight: 1, color: 'var(--ink-90)' }}>V</div></div>
            <div><div style={{ color: 'var(--ink-70)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase' }}>KP</div><div style={{ fontFamily: 'var(--font-pixel)', fontSize: 36, lineHeight: 1, color: 'var(--ink-90)' }}>1284</div></div>
            <div><div style={{ color: 'var(--ink-70)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase' }}>WIN RATE</div><div style={{ fontFamily: 'var(--font-pixel)', fontSize: 36, lineHeight: 1, color: 'var(--approve-green-dark)' }}>57%</div></div>
            <div><div style={{ color: 'var(--ink-70)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase' }}>STREAK</div><div style={{ fontFamily: 'var(--font-pixel)', fontSize: 36, lineHeight: 1, color: 'var(--stamp-red)' }}>+4</div></div>
          </div>
        </Dossier>
        <Panel title="RECENT MATCHES">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
            {[
              { r: '+18', win: true, vs: 'IVANOV_QQ', t: '12:04' },
              { r: '+22', win: true, vs: 'GUEST_2210', t: '08:51' },
              { r: '−14', win: false, vs: 'KOLYA77', t: '14:30' },
              { r: '+17', win: true, vs: 'OPP_AX91', t: '06:22' },
            ].map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '6px 10px', background: 'var(--bureau-90)', border: '1px solid var(--bureau-70)' }}>
                <span style={{ color: m.win ? 'var(--approve-green-light)' : 'var(--stamp-red-light)', fontWeight: 700 }}>{m.r} KP</span>
                <span style={{ color: 'var(--fg2)', letterSpacing: '0.04em' }}>vs {m.vs}</span>
                <span style={{ color: 'var(--fg3)' }}>{m.t}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ============== MATCH SEARCH ==============
function MatchSearchScreen({ onFound, onCancel }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 250);
    const found = setTimeout(onFound, 2400);
    return () => { clearInterval(id); clearTimeout(found); };
  }, [onFound]);
  const dots = '·'.repeat((tick % 4) + 1);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 28, background: 'rgba(12,13,10,0.7)' }}>
      <div className="t-h2" style={{ color: 'var(--fg2)', textAlign: 'center' }}>SEARCHING FOR OPPONENT{dots}</div>
      <div style={{ width: 360, height: 6, background: 'var(--bureau-80)', border: '1px solid var(--bureau-60)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, bottom: 0, width: 80, background: 'var(--stamp-red)',
          left: `${(tick * 6) % 440 - 80}px`, transition: 'left 250ms linear' }} />
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.1em', color: 'var(--fg3)', textTransform: 'uppercase' }}>
        REGION · EU · LATENCY 38 MS · QUEUE POSITION 3
      </div>
      <Button kind="ghost" hotkey="ESC" onClick={onCancel}>CANCEL</Button>
    </div>
  );
}

Object.assign(window, { LoginScreen, LobbyScreen, MatchSearchScreen });
