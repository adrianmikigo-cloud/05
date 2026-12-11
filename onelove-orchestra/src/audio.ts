// The "One Drop" groove: a tiny Web Audio reggae loop used in the hero as an
// ambient promo player. No copyrighted audio is embedded — the music is
// synthesised live in the browser. The one-drop: kick + rim/clave on beat 3.
//
// Tempo: 76 BPM. Key: G minor. Everything uses short envelopes so it can be
// started and stopped cleanly, and every node is disconnected after use.

type Engine = {
  ctx: AudioContext;
  master: GainNode;
  start(): void;
  stop(): void;
  setMuted(muted: boolean): void;
  isRunning(): boolean;
};

const BPM = 76;
const STEP = 60 / BPM / 4; // sixteenth note in seconds

const frequency: Record<string, number> = {
  G1: 49.0, Bb1: 58.27, D2: 73.42, G2: 98.0, F2: 87.31, Eb2: 77.78,
  Bb2: 116.54, D3: 146.83, G3: 196.0, F3: 174.61, Eb3: 155.56,
  Bb3: 233.08, D4: 293.66, G4: 392.0,
};

export function createGroove(): Engine {
  const AudioCtor: typeof AudioContext =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtor();
  const master = ctx.createGain();
  master.gain.value = 0.6;

  // Warm, slightly tape-ish master chain.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 20;
  comp.ratio.value = 3;
  comp.attack.value = 0.01;
  comp.release.value = 0.25;
  const warm = ctx.createBiquadFilter();
  warm.type = 'lowshelf';
  warm.frequency.value = 180;
  warm.gain.value = 2.5;
  master.connect(comp).connect(warm).connect(ctx.destination);

  // A short dotted-eighth feedback echo for the skank and melody.
  const delay = ctx.createDelay(1);
  delay.delayTime.value = STEP * 3;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.28;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 1800;
  delay.connect(delayFilter).connect(feedback).connect(delay);
  const delaySend = ctx.createGain();
  delaySend.gain.value = 0.22;
  delaySend.connect(delay);
  delayFilter.connect(master);

  let timer: number | null = null;
  let nextTime = 0;
  let step = 0;
  let running = false;
  let muted = false;

  const noiseBuffer = (() => {
    const length = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  })();

  function env(node: AudioNode, when: number, peak: number, attack: number, decay: number) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
    node.connect(g);
    g.connect(master);
    return { gain: g, stopAt: when + attack + decay + 0.05 };
  }

  function kick(when: number) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, when);
    osc.frequency.exponentialRampToValueAtTime(44, when + 0.16);
    const { gain, stopAt } = env(osc, when, 0.9, 0.004, 0.34);
    osc.start(when);
    osc.stop(stopAt);
    gain.gain.setValueAtTime(0.9, when + 0.01);
  }

  function rim(when: number, loud = 0.16) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 7;
    src.connect(bp);
    const { stopAt } = env(bp, when, loud, 0.001, 0.05);
    src.start(when);
    src.stop(stopAt);
  }

  function hat(when: number, loud = 0.06) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7500;
    src.connect(hp);
    const { stopAt } = env(hp, when, loud, 0.001, 0.03);
    src.start(when);
    src.stop(stopAt);
  }

  function bubbleBass(when: number, note: string, length = 0.16) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency[note], when);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, when);
    lp.frequency.exponentialRampToValueAtTime(160, when + length);
    osc.connect(lp);
    const { gain, stopAt } = env(lp, when, 0.5, 0.006, length);
    gain.gain.setValueAtTime(0.5, when + 0.01);
    osc.start(when);
    osc.stop(stopAt);
  }

  function skank(when: number, chord: string[]) {
    chord.forEach((note, index) => {
      const osc = ctx.createOscillator();
      osc.type = index === 0 ? 'square' : 'sawtooth';
      osc.frequency.value = frequency[note];
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = index === 0 ? 900 : 1500;
      osc.connect(lp);
      const { gain, stopAt } = env(lp, when, 0.055, 0.002, 0.07);
      gain.connect(delaySend);
      osc.start(when);
      osc.stop(stopAt);
    });
  }

  function skankStab(when: number, notes: string[], loud = 0.05) {
    notes.forEach((note) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = frequency[note];
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      osc.connect(lp);
      const { gain, stopAt } = env(lp, when, loud, 0.002, 0.16);
      gain.connect(delaySend);
      osc.start(when);
      osc.stop(stopAt);
    });
  }

  function bassline(when: number) {
    bubbleBass(when, 'G1', 0.14);
    bubbleBass(when + STEP * 3, 'Bb1', 0.1);
    bubbleBass(when + STEP * 6, 'D2', 0.12);
    bubbleBass(when + STEP * 8, 'G1', 0.14);
    bubbleBass(when + STEP * 11, 'F2', 0.1);
    bubbleBass(when + STEP * 14, 'Eb2', 0.1);
  }

  function melodyStep(when: number) {
    // Sparse melodica-like fragment answering the vocal phrase.
    const phrase = ['D4', 'G4', 'D4', 'Bb3', 'G3'];
    if (step % 8 === 0) {
      const note = phrase[(Math.floor(step / 8) % phrase.length + phrase.length) % phrase.length];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency[note], when);
      const { gain, stopAt } = env(osc, when, 0.04, 0.02, 0.28);
      gain.connect(delaySend);
      osc.start(when);
      osc.stop(stopAt);
    }
  }

  function step16(when: number) {
    const s = step % 16;
    // The one-drop: kick and rim on beat three, hats carrying the skank.
    if (s === 8) {
      kick(when);
      rim(when, 0.2);
    }
    if (s === 6 || s === 14) rim(when, 0.08);
    if (s % 2 === 0) hat(when, s % 4 === 0 ? 0.05 : 0.032);
    // Skank on the off-beat eighths (2 & 4 feel), classic reggae bubble.
    if (s === 2 || s === 10) skank(when, ["G2", "Bb2", "D3"]);
    if (s === 6 || s === 14) skank(when, ['G2', 'Bb2', 'D3']);
    if (s === 0 || s === 4 || s === 8 || s === 12) {
      // let the bass breathe with the one-drop
      if (s === 0) bassline(when);
    }
    if (s === 12) {
      bubbleBass(when, 'D2', 0.1);
    }
    // Light chord change every two bars: Bb maj -> Eb -> G minor.
    const bar = Math.floor(step / 16);
    if (s === 0 && bar % 8 === 4) {
      skankStab(when + STEP * 2, ['F3', 'Bb3', 'D4'], 0.04);
    }
    if (s === 0 && bar % 8 === 6) {
      skankStab(when + STEP * 2, ['Eb3', 'G3', 'Bb3'], 0.04);
    }
    melodyStep(when);
  }

  function schedule() {
    if (!running) return;
    while (nextTime < ctx.currentTime + 0.18) {
      step16(nextTime);
      nextTime += STEP;
      step += 1;
    }
    timer = window.setTimeout(schedule, 60);
  }

  return {
    ctx,
    master,
    start() {
      if (running) return;
      running = true;
      void ctx.resume();
      nextTime = ctx.currentTime + 0.08;
      step = 0;
      schedule();
    },
    stop() {
      running = false;
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
      void ctx.suspend();
    },
    setMuted(value: boolean) {
      muted = value;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(muted ? 0.0001 : 0.6, now, 0.06);
    },
    isRunning() {
      return running;
    },
  };
}

// A muted, warm "amp hum" for the one-drop orb idle state is unnecessary —
// the orb simply glows. Keep the module small and focused.
