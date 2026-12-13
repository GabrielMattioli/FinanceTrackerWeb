import { INTRO_TIMELINE as T } from './introTimeline';

/**
 * The intro's sound, synthesized live with Web Audio: no audio files to ship, cache or
 * allow in the CSP. Three beats that follow the picture:
 *   1. a rising four-note pluck as the chart bars grow (panned left to right, like the bars),
 *   2. a whoosh as the trend line sweeps, then a short "ta" and a deep "DUM" with a warm
 *      major chord when the icon lands,
 *   3. a two-strike coin "ka-ching" when the coin glints on the wallet.
 */

export interface IntroSound {
  /** Fades out and releases the audio device. Safe to call more than once. */
  stop: (fadeMs?: number) => void;
}

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
}

/**
 * Starts the sound, `elapsedMs` into the intro (beats already past are skipped). Browsers
 * only let a page make sound after the person has interacted with it (or, in Chrome, once
 * the app is installed or often used): when audio is blocked this quietly does nothing.
 */
export function startIntroSound(getElapsedMs: () => number): IntroSound {
  const Ctor = audioContextCtor();
  if (!Ctor) return { stop: () => {} };

  let ctx: AudioContext;
  try {
    ctx = new Ctor({ latencyHint: 'interactive' });
  } catch {
    return { stop: () => {} };
  }

  let stopped = false;
  let master: GainNode | null = null;

  const begin = () => {
    if (stopped || master) return;
    const elapsed = getElapsedMs();
    // Too late to be in sync with the picture: stay silent rather than play off-beat.
    if (elapsed > T.barsStart + 250) return;
    master = scheduleScore(ctx, elapsed);
  };

  if (ctx.state === 'running') {
    begin();
  } else {
    ctx.resume().then(begin, () => {});
  }

  return {
    stop: (fadeMs = 400) => {
      if (stopped) return;
      stopped = true;
      // Nothing audible yet (e.g. React StrictMode's dev-only remount): cut, don't fade.
      if (getElapsedMs() < T.barsStart) fadeMs = 0;
      const close = () => {
        ctx.close().catch(() => {});
      };
      if (master && ctx.state === 'running') {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(0, now + fadeMs / 1000);
        window.setTimeout(close, fadeMs + 50);
      } else {
        close();
      }
    },
  };
}

/**
 * The "all caught up" reward on the Pending page: a quick rising C-E-G and the same coin
 * "ka-ching" as the intro, so the sound means "your money is in order" across the app.
 * Fire-and-forget; silent when the browser blocks audio.
 */
let lastAchievementAt = 0;

export function playAchievementSound(): void {
  // One chime per moment: StrictMode (dev) runs effects twice, and a double tap shouldn't echo.
  const now = performance.now();
  if (now - lastAchievementAt < 800) return;
  lastAchievementAt = now;

  const Ctor = audioContextCtor();
  if (!Ctor) return;
  let ctx: AudioContext;
  try {
    ctx = new Ctor({ latencyHint: 'interactive' });
  } catch {
    return;
  }
  // Release the device once the tail has rung out (or if audio never got allowed).
  window.setTimeout(() => {
    ctx.close().catch(() => {});
  }, 2600);

  const play = () => {
    const { out } = createMix(ctx);
    const t = ctx.currentTime + 0.03;
    [1046.5, 1318.51, 1567.98].forEach((freq, i) => {
      pluck(ctx, out, t + i * 0.075, freq, (i - 1) * 0.3, 0.13);
    });
    bell(ctx, out, t + 0.26, 1567.98, 0.32, 0.2, 0.12);
    bell(ctx, out, t + 0.335, 2093.0, 0.9, 0.25, 0.14);
    [3520, 4186, 3951, 4699].forEach((freq, i) => {
      bell(ctx, out, t + 0.5 + i * 0.06, freq, 0.18, i % 2 ? 0.5 : -0.3, 0.03);
    });
  };

  if (ctx.state === 'running') play();
  else ctx.resume().then(play, () => {});
}

/** Dry bus + a generated hall reverb, into a gentle limiter. */
function createMix(ctx: AudioContext): { master: GainNode; out: Out } {
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.25;
  master.connect(limiter).connect(ctx.destination);

  const dry = ctx.createGain();
  dry.connect(master);

  const reverb = ctx.createConvolver();
  reverb.buffer = makeImpulse(ctx, 2.4, 2.6);
  const wet = ctx.createGain();
  wet.gain.value = 0.32;
  reverb.connect(wet).connect(master);

  /** Routes a voice to the dry bus and, scaled, to the reverb. */
  const out = (node: AudioNode, pan = 0, send = 0.6): void => {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    node.connect(panner);
    panner.connect(dry);
    const sendGain = ctx.createGain();
    sendGain.gain.value = send;
    panner.connect(sendGain).connect(reverb);
  };

  return { master, out };
}

/** Builds the mixing graph and schedules every note. Returns the master gain. */
function scheduleScore(ctx: AudioContext, elapsedMs: number): GainNode {
  const base = ctx.currentTime + 0.03;
  const at = (ms: number) => base + (ms - elapsedMs) / 1000;
  const due = (ms: number) => ms >= elapsedMs;

  const { master, out } = createMix(ctx);
  const noise = makeNoise(ctx);

  // --- 1. Chart bars: G4 C5 E5 G5, one per bar, left to right. ---
  const barNotes = [392.0, 523.25, 659.25, 783.99];
  const barPans = [-0.45, -0.15, 0.15, 0.45];
  barNotes.forEach((freq, i) => {
    const ms = T.barsStart + i * T.barsStagger + 60; // the bar's spring peaks a beat after it starts
    if (due(ms)) pluck(ctx, out, at(ms), freq, barPans[i], 0.2 + i * 0.02);
  });

  // --- Trend line: filtered-noise whoosh panned with the line, rising in pitch. ---
  if (due(T.trendStart)) {
    const t0 = at(T.trendStart);
    const dur = (T.trendDuration + 260) / 1000;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(350, t0);
    band.frequency.exponentialRampToValueAtTime(4200, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.7, t0);
    pan.pan.linearRampToValueAtTime(0.7, t0 + dur);
    src.connect(band).connect(g).connect(pan);
    out(pan, 0, 0.5);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // --- 2a. "ta": a short, tight knock as the chart drops into the wallet. ---
  if (due(T.chartOut)) {
    const t0 = at(T.chartOut);
    kick(ctx, out, t0, 150, 70, 0.14, 0.45);
  }

  // --- 2b. "DUM": deep boom + a C major (add9) chord swelling open, as the icon lands. ---
  if (due(T.hit)) {
    const t0 = at(T.hit);
    kick(ctx, out, t0, 95, 38, 0.6, 0.95);
    chord(ctx, out, t0, [130.81, 196.0, 261.63, 329.63, 392.0, 587.33]);
    // A soft cymbal-like air on top.
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
    src.connect(hp).connect(g);
    out(g, 0, 0.9);
    src.start(t0);
    src.stop(t0 + 1.3);
  }

  // --- 3. "ka-ching": two bright coin strikes on the clasp (right of center), then glitter. ---
  if (due(T.coin)) {
    bell(ctx, out, at(T.coin), 1567.98, 0.32, 0.25, 0.13);
    bell(ctx, out, at(T.coin + 75), 2093.0, 0.9, 0.3, 0.15);
    const glitter = [3520, 4186, 3951, 4699, 5274];
    glitter.forEach((freq, i) => {
      const ms = T.coin + 180 + i * 55;
      bell(ctx, out, at(ms), freq, 0.18, (i % 2 ? 0.55 : 0.1), 0.035);
    });
  }

  return master;
}

type Out = (node: AudioNode, pan?: number, send?: number) => void;

/** A short plucked note (triangle + soft octave), like a marimba-ish mallet. */
function pluck(ctx: AudioContext, out: Out, t0: number, freq: number, pan: number, peak: number): void {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(5200, t0);
  lp.frequency.exponentialRampToValueAtTime(1400, t0 + 0.4);
  lp.connect(g);
  out(g, pan, 0.55);

  const a = ctx.createOscillator();
  a.type = 'triangle';
  a.frequency.value = freq;
  const b = ctx.createOscillator();
  b.type = 'sine';
  b.frequency.value = freq * 2;
  const bGain = ctx.createGain();
  bGain.gain.value = 0.35;
  a.connect(lp);
  b.connect(bGain).connect(lp);
  for (const osc of [a, b]) {
    osc.start(t0);
    osc.stop(t0 + 0.6);
  }
}

/** A pitched-down sine thump: the body of a drum hit. */
function kick(
  ctx: AudioContext, out: Out, t0: number,
  fromHz: number, toHz: number, decay: number, peak: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(fromHz, t0);
  osc.frequency.exponentialRampToValueAtTime(toHz, t0 + decay * 0.6);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay + 0.9 * decay);
  osc.connect(g);
  out(g, 0, 0.35);
  osc.start(t0);
  osc.stop(t0 + decay * 2 + 0.1);
}

/** Detuned saw pad through a lowpass that blooms open and settles: the warm swell. */
function chord(ctx: AudioContext, out: Out, t0: number, freqs: number[]): void {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.8;
  lp.frequency.setValueAtTime(280, t0);
  lp.frequency.exponentialRampToValueAtTime(2600, t0 + 0.35);
  lp.frequency.exponentialRampToValueAtTime(700, t0 + 2.4);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.05);
  g.gain.setValueAtTime(0.5, t0 + 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.8);
  lp.connect(g);
  out(g, 0, 0.8);

  freqs.forEach((freq, i) => {
    for (const cents of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = cents;
      const voice = ctx.createGain();
      // Quieter as the notes climb, so the chord stays round rather than bright.
      voice.gain.value = 0.05 / (1 + i * 0.25);
      osc.connect(voice).connect(lp);
      osc.start(t0);
      osc.stop(t0 + 2.9);
    }
  });
}

/** A struck metal tone with inharmonic partials: the coin. */
function bell(
  ctx: AudioContext, out: Out, t0: number,
  freq: number, decay: number, pan: number, peak: number,
): void {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  out(g, pan, 0.7);
  const partials: [number, number][] = [[1, 1], [2.76, 0.45], [5.4, 0.22], [8.93, 0.1]];
  for (const [ratio, level] of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    const pg = ctx.createGain();
    pg.gain.value = level;
    osc.connect(pg).connect(g);
    osc.start(t0);
    osc.stop(t0 + decay + 0.05);
  }
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A stereo, exponentially decaying noise burst: a cheap, convincing room. */
function makeImpulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return buffer;
}
