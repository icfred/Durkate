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
  /**
   * Active scheduling offset (seconds, relative to ctx.currentTime). Set by
   * `schedule()` around a voice call so all helpers schedule into the
   * future at sample-accurate offsets. Reset to 0 between calls.
   */
  scheduleOffset: number;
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
  state = { ctx, master, noiseBuffer, scheduleOffset: 0 };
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
  const t0 = s.ctx.currentTime + s.scheduleOffset + (opts.startOffset ?? 0);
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
  const t0 = s.ctx.currentTime + s.scheduleOffset + (opts.startOffset ?? 0);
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

/**
 * Step-quantized fuzz curve. Stair-stepping a smooth wave to N bits gives a
 * gritty 8-bit timbre rich in aliased harmonics — sounds like a beat-up
 * propaganda speaker, not a glossy synth.
 */
const crushCurve = (bits: number): Float32Array<ArrayBuffer> => {
  const samples = 1024;
  // Allocate via ArrayBuffer so the resulting view is typed as
  // `Float32Array<ArrayBuffer>`, matching `WaveShaperNode.curve`'s
  // signature under TS strict generics.
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const steps = Math.pow(2, bits);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.round(x * steps) / steps;
  }
  return curve;
};

interface CrushedToneOpts {
  freq: number;
  freqEnd?: number;
  duration: number;
  gain: number;
  startOffset?: number;
  /** Detune (cents) on the 2nd osc — beats produce chiptune chorusing. */
  detuneCents?: number;
  /** Bit-depth of the quantization curve. Lower = grittier. 3–5 is the
   *  sweet spot; below 3 turns into pure noise. */
  bits?: number;
  /** Post-fuzz lowpass cutoff (Hz). Tames upper-band aliasing harshness. */
  cutoff?: number;
  attack?: number;
}

/**
 * Two slightly-detuned square oscillators → bitcrush curve → lowpass →
 * envelope. Used by the round-end voices for that fuzzy retro arcade feel.
 */
const crushedTone = (s: BusState, opts: CrushedToneOpts): void => {
  const t0 = s.ctx.currentTime + s.scheduleOffset + (opts.startOffset ?? 0);
  const detune = opts.detuneCents ?? 8;
  const bits = opts.bits ?? 4;
  const cutoff = opts.cutoff ?? 2400;

  const oscA = s.ctx.createOscillator();
  const oscB = s.ctx.createOscillator();
  oscA.type = 'square';
  oscB.type = 'square';
  oscA.frequency.setValueAtTime(opts.freq, t0);
  oscB.frequency.setValueAtTime(opts.freq, t0);
  oscB.detune.value = detune;
  if (opts.freqEnd !== undefined) {
    oscA.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + opts.duration);
    oscB.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + opts.duration);
  }

  const shaper = s.ctx.createWaveShaper();
  shaper.curve = crushCurve(bits);
  shaper.oversample = '2x';

  const lp = s.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = cutoff;

  const env = s.ctx.createGain();
  const a = opts.attack ?? 0.005;
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(opts.gain, t0 + a);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

  oscA.connect(shaper);
  oscB.connect(shaper);
  shaper.connect(lp).connect(env).connect(s.master);

  oscA.start(t0);
  oscB.start(t0);
  oscA.stop(t0 + opts.duration + 0.05);
  oscB.stop(t0 + opts.duration + 0.05);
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
  // Defender takes — heavy reluctant drag. Lower brush band, longer
  // sustain, plus a sub-thump at the tail (cards dropping into your
  // hand). Subtle bitcrush coloration on the bottom for "wrong move"
  // weight.
  'card-take': (s) => {
    noiseBurst(s, {
      duration: 0.26,
      freq: jitter(540, 60),
      freqEnd: 240,
      q: 3,
      gain: 0.2,
      highpass: 180,
    });
    noiseBurst(s, {
      duration: 0.18,
      freq: jitter(1100, 60),
      freqEnd: 460,
      q: 3,
      gain: 0.1,
      startOffset: 0.06,
      highpass: 350,
    });
    // Sub thump landing in hand.
    crushedTone(s, {
      freq: 95,
      freqEnd: 55,
      duration: 0.14,
      gain: 0.18,
      bits: 3,
      cutoff: 380,
      detuneCents: 5,
      startOffset: 0.16,
    });
  },
  // Pass / forward — sharp paper-edge slap with a punchy thunk under it.
  // Currently this read as too soft against card-snap; new version is
  // decisive and present without being louder than snap.
  'card-pass': (s) => {
    // High edge tick — the paper crease catching.
    noiseBurst(s, {
      duration: 0.05,
      freq: jitter(2200, 80),
      q: 7,
      gain: 0.14,
      highpass: 1500,
      attack: 0.001,
    });
    // Lower whoosh tail.
    noiseBurst(s, {
      duration: 0.08,
      freq: 1400,
      freqEnd: 600,
      q: 4,
      gain: 0.09,
      startOffset: 0.02,
      highpass: 500,
    });
    // Punchy bitcrushed sub for weight.
    crushedTone(s, {
      freq: 145,
      freqEnd: 70,
      duration: 0.1,
      gain: 0.18,
      bits: 3,
      cutoff: 600,
      detuneCents: 4,
      startOffset: 0.01,
    });
  },
  // Illegal-card buzzer — sharp, dry rejection. Single 2-bit square pulse
  // at 180 Hz with a tight static tick at the head. ~60ms.
  'card-illegal': (s) => {
    crushedTone(s, {
      freq: 180,
      duration: 0.06,
      gain: 0.2,
      bits: 2,
      cutoff: 500,
      detuneCents: 6,
      attack: 0.001,
    });
    noiseBurst(s, {
      duration: 0.02,
      freq: 1500,
      q: 6,
      gain: 0.1,
      highpass: 1000,
      attack: 0.001,
    });
  },
  // Card pulled from talon during a refill. Crisp single-card brush; if
  // multiple draw in sequence the caller chains them.
  'card-draw': (s) => {
    noiseBurst(s, {
      duration: 0.06,
      freq: jitter(1400, 80),
      freqEnd: 800,
      q: 5,
      gain: 0.12,
      highpass: 600,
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
  // Round resolved cleanly (defender beat all attacks) — bureaucratic
  // "approved" buzzer. Single dry low-band square pulse, no melody, no
  // pitch movement — flat acceptance, like the next form being filed.
  // Plus a paper flap tail for the dossier moving off the table.
  'round-end-clean': (s) => {
    crushedTone(s, {
      freq: 196,           // G3 — sub-bureau register
      duration: 0.14,
      gain: 0.18,
      bits: 2,             // hard step quantization
      cutoff: 700,         // muffled, distant
      detuneCents: 6,
    });
    // Paper flap follow-through.
    noiseBurst(s, {
      duration: 0.11,
      freq: 720,
      q: 3,
      gain: 0.08,
      startOffset: 0.05,
      highpass: 350,
    });
  },
  // Round resolved with a take (defender failed) — REJECTED buzzer.
  // Two squares at a tritone interval (F2 + B2), pitch-sagging downward,
  // 2-bit crush, low cutoff. Dissonant by design — this should sound
  // wrong, oppressive, mechanical. Static crackle underneath.
  'round-end-take': (s) => {
    crushedTone(s, {
      freq: 87,            // F2
      freqEnd: 73,         // sag down
      duration: 0.32,
      gain: 0.18,
      bits: 2,
      cutoff: 600,
      detuneCents: 12,
    });
    crushedTone(s, {
      freq: 123,           // B2 — tritone above F2
      freqEnd: 104,        // sag down
      duration: 0.32,
      gain: 0.13,
      bits: 2,
      cutoff: 600,
      detuneCents: 12,
    });
    // Low static under the buzz.
    noiseBurst(s, {
      duration: 0.36,
      freq: 1100,
      q: 0.9,
      gain: 0.09,
      highpass: 200,
    });
  },
  // Your turn begins — single dry stamp click. Low thud + paper tick.
  // Short and percussive; attention without ceremony.
  'phase-yours': (s) => {
    crushedTone(s, {
      freq: 110,
      freqEnd: 55,
      duration: 0.08,
      gain: 0.18,
      bits: 2,
      cutoff: 600,
      detuneCents: 4,
    });
    noiseBurst(s, {
      duration: 0.03,
      freq: 1800,
      q: 6,
      gain: 0.1,
      highpass: 1200,
      attack: 0.001,
    });
  },
  // Opponent's turn begins — softer paper shuffle, no thud. Reads as
  // "another desk handling the file now".
  'phase-theirs': (s) => {
    noiseBurst(s, {
      duration: 0.12,
      freq: 700,
      freqEnd: 380,
      q: 4,
      gain: 0.1,
      highpass: 280,
    });
  },
  // Match start — heavy mechanical clunk + dossier drop. Gear engaging,
  // forms hitting the desk. ~400ms.
  'match-start': (s) => {
    // Sub clunk.
    crushedTone(s, {
      freq: 90,
      freqEnd: 50,
      duration: 0.18,
      gain: 0.22,
      bits: 2,
      cutoff: 500,
      detuneCents: 4,
    });
    // Paper riffle — chained brushes.
    noiseBurst(s, {
      duration: 0.18,
      freq: 1200,
      freqEnd: 600,
      q: 4,
      gain: 0.1,
      highpass: 400,
      startOffset: 0.06,
    });
    noiseBurst(s, {
      duration: 0.14,
      freq: 1600,
      freqEnd: 800,
      q: 4,
      gain: 0.08,
      highpass: 600,
      startOffset: 0.14,
    });
    // Settle hiss.
    noiseBurst(s, {
      duration: 0.2,
      freq: 1800,
      q: 1.2,
      gain: 0.05,
      highpass: 800,
      startOffset: 0.2,
    });
  },
  // Clock-low pulse — single sub-bass thump designed to be re-fired by
  // the caller (e.g. once per second) for tension building. Kept short
  // so consecutive pulses don't overlap.
  'clock-low': (s) => {
    crushedTone(s, {
      freq: 70,
      duration: 0.08,
      gain: 0.16,
      bits: 2,
      cutoff: 350,
    });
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
  // Catalogue tab switch — papery thunk, lower than ui-click.
  'ui-tab': (s) => {
    tone(s, {
      freq: 220,
      freqEnd: 140,
      duration: 0.07,
      type: 'sine',
      gain: 0.14,
    });
    noiseBurst(s, {
      duration: 0.04,
      freq: 1100,
      q: 5,
      gain: 0.07,
      highpass: 700,
    });
  },
  // Lootbox open — anticipation whoosh, mid-band noise sweep up.
  'lootbox-open': (s) => {
    noiseBurst(s, {
      duration: 0.32,
      freq: 400,
      freqEnd: 1800,
      q: 3,
      gain: 0.16,
      highpass: 200,
    });
    tone(s, {
      freq: 220,
      freqEnd: 660,
      duration: 0.32,
      type: 'sine',
      gain: 0.1,
    });
  },
  // Roulette tick — mechanical typewriter clack used for the CS:GO-style
  // case-opening sequence. Designed to sit at any density: very short
  // (~28ms), sharp attack, mid-band burst with a low click body so dense
  // bursts at the start of the deceleration don't smear.
  'lootbox-tick': (s) => {
    noiseBurst(s, {
      duration: 0.028,
      freq: jitter(1100, 90),
      q: 5,
      gain: 0.16,
      highpass: 700,
      attack: 0.001,
    });
    // Low click underneath for body and weight.
    crushedTone(s, {
      freq: jitter(170, 30),
      duration: 0.04,
      gain: 0.1,
      bits: 2,
      cutoff: 500,
      detuneCents: 3,
    });
  },
  // Common reveal — soft single chime.
  'lootbox-reveal-common': (s) => {
    tone(s, { freq: 587, duration: 0.18, type: 'sine', gain: 0.16 });
    tone(s, { freq: 880, duration: 0.22, type: 'sine', gain: 0.1, startOffset: 0.04 });
  },
  // Rare reveal — bright two-note ascent with shimmer.
  'lootbox-reveal-rare': (s) => {
    tone(s, { freq: 659, duration: 0.16, type: 'sine', gain: 0.18 });
    tone(s, { freq: 988, duration: 0.22, type: 'sine', gain: 0.18, startOffset: 0.1 });
    tone(s, { freq: 1318, duration: 0.28, type: 'triangle', gain: 0.1, startOffset: 0.18 });
  },
  // Epic reveal — fanfare arpeggio + stamp transient. Bigger and brassier.
  'lootbox-reveal-epic': (s) => {
    // Brassy arpeggio C5–E5–G5–C6.
    tone(s, { freq: 523, duration: 0.16, type: 'triangle', gain: 0.2 });
    tone(s, { freq: 659, duration: 0.16, type: 'triangle', gain: 0.2, startOffset: 0.09 });
    tone(s, { freq: 784, duration: 0.2, type: 'triangle', gain: 0.2, startOffset: 0.18 });
    tone(s, { freq: 1046, duration: 0.36, type: 'triangle', gain: 0.22, startOffset: 0.28 });
    // Low resonant ring underneath.
    tone(s, { freq: 130, duration: 0.55, type: 'sine', gain: 0.18, startOffset: 0.05 });
    // Sparkle wash on top.
    noiseBurst(s, {
      duration: 0.5,
      freq: 4000,
      freqEnd: 7000,
      q: 4,
      gain: 0.08,
      startOffset: 0.18,
      highpass: 3000,
    });
  },
  // Coin chime — bright two-note +shimmer. Used for earnings toast.
  'coin-chime': (s) => {
    tone(s, { freq: 1175, duration: 0.12, type: 'sine', gain: 0.16 });
    tone(s, { freq: 1568, duration: 0.18, type: 'sine', gain: 0.16, startOffset: 0.06 });
    noiseBurst(s, {
      duration: 0.14,
      freq: 4500,
      q: 8,
      gain: 0.06,
      startOffset: 0.04,
      highpass: 3500,
    });
  },
  // Cosmetic equipped — short positive ping.
  'cosmetic-equip': (s) => {
    tone(s, { freq: 784, duration: 0.1, type: 'sine', gain: 0.16 });
    tone(s, { freq: 1175, duration: 0.14, type: 'sine', gain: 0.16, startOffset: 0.05 });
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
  schedule: (id, offsetSeconds) => {
    if (muted) return;
    const s = ensureState();
    if (!s) return;
    resumeIfNeeded(s.ctx);
    // Set a temporary scheduling offset so the voice's helpers schedule
    // their Web Audio events at sample-accurate future times. Reset
    // afterwards so subsequent regular `play` calls are unaffected.
    const prev = s.scheduleOffset;
    s.scheduleOffset = Math.max(0, offsetSeconds);
    try {
      voices[id](s);
    } finally {
      s.scheduleOffset = prev;
    }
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
