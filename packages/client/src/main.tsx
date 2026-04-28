import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { FontGate } from './ui/FontGate';
import { setSfxBus, setSfxMuted } from './audio/sfx';
import { webAudioBus } from './audio/webAudioBus';
import { SfxTestPanel } from './audio/SfxTestPanel';
import './index.css';

setSfxBus(webAudioBus);
try {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('durak.sfxMuted') === '1') {
    setSfxMuted(true);
  }
} catch {
  /* localStorage may be blocked in some embeds — leave defaults */
}

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('root element missing');

// `#sfx-test` opens the audio bench instead of the app shell. No auth, no
// game state — just a bank of buttons against the live `webAudioBus`.
const isSfxTest =
  typeof window !== 'undefined' && window.location.hash === '#sfx-test';

createRoot(rootEl).render(
  <StrictMode>
    {isSfxTest ? (
      <SfxTestPanel />
    ) : (
      <FontGate>
        <App />
      </FontGate>
    )}
  </StrictMode>,
);
