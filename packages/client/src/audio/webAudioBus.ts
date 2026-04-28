import type { SfxBus, SfxId } from './sfx';

/**
 * Procedurally synthesized SFX bus. No audio assets — every sound is built
 * from oscillators + filtered noise so the whole thing ships in a few KB.
 *
 * The AudioContext is created lazily on the first `play()` call. Browsers
 * require a user gesture to start audio; SFX are only triggered from input
 * handlers, so the first call always lands inside an allowed gesture.
 */

interface BusState {
  ctx: AudioContext;
  master: GainNode;
  noiseBuffer: AudioBuffer;
}

let state: BusState | null = null;
let muted = false;
let volume = 0.35;

const ensureState = (): BusState | null => {
  if (state) return state;
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : volume;
  master.connect(ctx.destination);
  // White-noise buffer reused by every noise-based voice.
  const len = Math.floor(ctx.sampleRate * 0.5);
  const noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  state = { ctx, master, noiseBuffer };
  return state;
};

const resumeIfNeeded = (ctx: AudioContext): void => {
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
};

interface NoiseOpts {
  duration: number;
  freq: number;
  q: number;
  gain: number;
  startOffset?: number;
  attack?: number;
  /** Optional sweep target frequency over `duration`. */
  freqEnd?: number;
  highpass?: number;
}

const noiseBurst = (s: BusState, opts: NoiseOpts): void => {
  const t0 = s.ctx.currentTime + (opts.startOffset ?? 0);
  const src = s.ctx.createBufferSource();
  src.buffer = s.noiseBuffer;
  src.loop = true;

  const filter = s.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(opts.freq, t0);
  filter.Q.value = opts.q;
  if (opts.freqEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + opts.duration);
  }

  const env = s.ctx.createGain();
  const a = opts.attack ?? 0.005;
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(opts.gain, t0 + a);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

  let tail: AudioNode = filter;
  if (opts.highpass !== undefined) {
    const hp = s.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = opts.highpass;
    filter.connect(hp);
    tail = hp;
  }
  src.connect(filter);
  tail.connect(env);
  env.connect(s.master);

  src.start(t0);
  src.stop(t0 + opts.duration + 0.05);
};

interface ToneOpts {
  freq: number;
  duration: number;
  type?: OscillatorType;
  gain: number;
  startOffset?: number;
  attack?: number;
  freqEnd?: number;
}

const tone = (s: BusState, opts: ToneOpts): void => {
  const t0 = s.ctx.currentTime + (opts.startOffset ?? 0);
  const osc = s.ctx.createOscillator();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + opts.duration);
  }
  const env = s.ctx.createGain();
  const a = opts.attack ?? 0.003;
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(opts.gain, t0 + a);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);
  osc.connect(env).connect(s.master);
  osc.start(t0);
  osc.stop(t0 + opts.duration + 0.05);
};

/** Tiny ±cents pitch wobble so repeated plays don't sound mechanical. */
const jitter = (base: number, cents: number): number => {
  const ratio = Math.pow(2, ((Math.random() * 2 - 1) * cents) / 1200);
  return base * ratio;
};

const voices: Record<SfxId, (s: BusState) => void> = {
  // Brief paper-tick — used for selection feedback / sort cycles.
  'card-tick': (s) => {
    noiseBurst(s, {
      duration: 0.04,
      freq: jitter(2400, 80),
      q: 8,
      gain: 0.18,
      highpass: 1500,
    });
  },
  // Card placed on table — soft thump + click on top.
  'card-snap': (s) => {
    tone(s, {
      freq: jitter(140, 40),
      freqEnd: 70,
      duration: 0.07,
      type: 'sine',
      gain: 0.22,
    });
    noiseBurst(s, {
      duration: 0.05,
      freq: jitter(1800, 60),
      q: 6,
      gain: 0.12,
      highpass: 1200,
    });
  },
  // Sort cycle / face-flip — short paper rustle sweeping down.
  'card-flip': (s) => {
    noiseBurst(s, {
      duration: 0.12,
      freq: 1600,
      freqEnd: 700,
      q: 5,
      gain: 0.14,
      highpass: 500,
    });
  },
  // Defender takes — multiple soft brushes layered.
  'card-take': (s) => {
    noiseBurst(s, {
      duration: 0.18,
      freq: jitter(900, 80),
      freqEnd: 500,
      q: 4,
      gain: 0.16,
      highpass: 350,
    });
    noiseBurst(s, {
      duration: 0.14,
      freq: jitter(1400, 80),
      freqEnd: 800,
      q: 4,
      gain: 0.1,
      startOffset: 0.06,
      highpass: 600,
    });
  },
  // Pass / forward — softer than snap, lower thump only.
  'card-pass': (s) => {
    tone(s, {
      freq: jitter(110, 60),
      freqEnd: 60,
      duration: 0.09,
      type: 'sine',
      gain: 0.18,
    });
    noiseBurst(s, {
      duration: 0.04,
      freq: 1200,
      q: 4,
      gain: 0.06,
      highpass: 800,
    });
  },
  // Generic UI button click.
  'ui-click': (s) => {
    noiseBurst(s, {
      duration: 0.03,
      freq: jitter(1300, 50),
      q: 10,
      gain: 0.16,
      highpass: 900,
    });
  },
  // Reserved for hover; very subtle high blip.
  'ui-hover': (s) => {
    tone(s, {
      freq: jitter(900, 30),
      duration: 0.04,
      type: 'sine',
      gain: 0.06,
    });
  },
  // Round resolved (defender beat all) — short two-note up.
  'round-end-clean': (s) => {
    tone(s, { freq: 660, duration: 0.09, type: 'sine', gain: 0.14 });
    tone(s, { freq: 880, duration: 0.12, type: 'sine', gain: 0.14, startOffset: 0.07 });
  },
  // Round resolved (defender took) — short two-note down.
  'round-end-take': (s) => {
    tone(s, { freq: 520, duration: 0.1, type: 'sine', gain: 0.14 });
    tone(s, { freq: 392, duration: 0.14, type: 'sine', gain: 0.14, startOffset: 0.08 });
  },
  // Heavy ink-stamp slam used on game-over.
  'game-stamp': (s) => {
    tone(s, {
      freq: 180,
      freqEnd: 50,
      duration: 0.12,
      type: 'square',
      gain: 0.22,
    });
    noiseBurst(s, {
      duration: 0.08,
      freq: 800,
      q: 2,
      gain: 0.18,
      highpass: 200,
    });
  },
  // Match won — major arpeggio.
  'game-win': (s) => {
    tone(s, { freq: 523, duration: 0.12, type: 'triangle', gain: 0.18 });
    tone(s, { freq: 659, duration: 0.12, type: 'triangle', gain: 0.18, startOffset: 0.1 });
    tone(s, { freq: 784, duration: 0.2, type: 'triangle', gain: 0.18, startOffset: 0.2 });
  },
  // Match lost — minor descent.
  'game-lose': (s) => {
    tone(s, { freq: 523, duration: 0.12, type: 'triangle', gain: 0.16 });
    tone(s, { freq: 466, duration: 0.14, type: 'triangle', gain: 0.16, startOffset: 0.1 });
    tone(s, { freq: 349, duration: 0.22, type: 'triangle', gain: 0.16, startOffset: 0.22 });
  },
};

export const webAudioBus: SfxBus = {
  play: (id) => {
    if (muted) return;
    const s = ensureState();
    if (!s) return;
    resumeIfNeeded(s.ctx);
    const voice = voices[id];
    voice(s);
  },
  setMuted: (next) => {
    muted = next;
    if (state) state.master.gain.value = muted ? 0 : volume;
  },
  setVolume: (next) => {
    volume = Math.max(0, Math.min(1, next));
    if (state && !muted) state.master.gain.value = volume;
  },
};
