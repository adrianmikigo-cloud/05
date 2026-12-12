// Instruments for Ślad dźwięku.
//
// Everything is synthesised with Web Audio — oscillators, filtered noise and
// envelopes. No sample files, so the same voices work live and in the offline
// render used by the WAV export.

const mtof = (note) => 440 * Math.pow(2, (note - 69) / 12);

/** One noise buffer per context, reused by hats, snares, vinyl crackle. */
export function noiseBuffer(ctx) {
  if (ctx.__noise) return ctx.__noise;
  const length = Math.ceil(ctx.sampleRate * 2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x9e3779b9;
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 1013904223) >>> 0;
    data[i] = seed / 2147483648 - 1;
  }
  ctx.__noise = buffer;
  return buffer;
}

/** Stereo impulse response for the plate-ish reverb. */
export function impulse(ctx, seconds = 2.4, decay = 2.3) {
  const rate = ctx.sampleRate;
  const length = Math.ceil(rate * seconds);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let seed = 0x1234abcd + channel * 7919;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const envelope = Math.pow(1 - i / length, decay);
      data[i] = (seed / 2147483648 - 1) * envelope;
    }
  }
  return buffer;
}

/* ------------------------------------------------------------- envelopes --- */

function decayEnv(ctx, t, peak, attack, decay) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return gain;
}

function gateEnv(ctx, t, peak, attack, duration, release) {
  const gain = ctx.createGain();
  const level = Math.max(0.0002, peak);
  const hold = Math.max(t + attack + 0.01, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(level, t + attack);
  gain.gain.setValueAtTime(level, hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, hold + release);
  return gain;
}

/** Sends a finished voice to the master bus plus the reverb / delay sends. */
/**
 * Reverb made of delay lines instead of a ConvolverNode.
 *
 * ConvolverNode picks a random offset inside the impulse response on every
 * render, so two offline renders of the same bars differ by a few LSB in a
 * couple of hundred samples. That is inaudible but it made the WAV export
 * impossible to reproduce. Four combs plus two allpasses are fully
 * deterministic and sound close enough for a bed of reverb.
 */
export function deterministicReverb(ctx) {
  const input = ctx.createGain();
  const output = ctx.createGain();

  // Four parallel comb filters. Each one is a clean delay loop: delay → damp →
  // feedback → delay. Allpass loops with unity-ish gain are easy to get wrong
  // and can ring up to NaN, so they are left out on purpose.
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((seconds) => {
    const delay = ctx.createDelay(0.2);
    delay.delayTime.value = seconds;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.72;
    const out = ctx.createGain();
    out.gain.value = 0.25;
    input.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(out);
    out.connect(output);
    return delay;
  });

  input.connect(output);
  return { input, output };
}

/**
 * Velocity for the note currently being scheduled. The scheduler sets it right
 * before calling a voice, and route() applies it once at the source instead of
 * making all twelve voices take an extra gain parameter.
 */
let velocityScale = 1;

export function route(ctx, rig, node, { reverb = 0, delay = 0, pan = 0 } = {}) {
  let last = node;
  if (velocityScale < 0.995) {
    const trim = ctx.createGain();
    trim.gain.value = Math.max(0, velocityScale);
    last.connect(trim);
    last = trim;
  }
  if (pan && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    last.connect(panner);
    last = panner;
  }
  last.connect(rig.master);
  if (reverb > 0 && rig.reverb) {
    const send = ctx.createGain();
    send.gain.value = reverb;
    last.connect(send);
    send.connect(rig.reverb);
  }
  if (delay > 0 && rig.delay) {
    const send = ctx.createGain();
    send.gain.value = delay;
    last.connect(send);
    send.connect(rig.delay);
  }
}

/* ----------------------------------------------------------------- voices --- */

const asNotes = (midi) => (Array.isArray(midi) ? midi : [midi]);

const VOICE_DEFS = {
  /** Reggae organ skank — two detuned squares, short gate. */
  organ(ctx, rig, t, midi, duration) {
    const notes = asNotes(midi);
    const gain = gateEnv(ctx, t, 0.085 / Math.sqrt(notes.length), 0.004, duration, 0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, t);
    filter.Q.value = 0.9;
    gain.connect(filter);
    for (const note of notes) {
      for (const detune of [-8, 8]) {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = mtof(note);
        osc.detune.value = detune;
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + duration + 0.2);
      }
    }
    route(ctx, rig, filter, { reverb: 0.16, delay: 0.08 });
  },

  /** Guitar / muted chops — band-passed saw. */
  guitar(ctx, rig, t, midi, duration) {
    const notes = asNotes(midi);
    const gain = gateEnv(ctx, t, 0.11 / Math.sqrt(notes.length), 0.003, duration, 0.06);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1450;
    band.Q.value = 1.2;
    gain.connect(band);
    for (const note of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = mtof(note);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + duration + 0.15);
    }
    route(ctx, rig, band, { reverb: 0.18, delay: 0.14, pan: -0.12 });
  },

  /** Electric piano — sine body with a soft octave sparkle. */
  rhodes(ctx, rig, t, midi, duration) {
    const notes = asNotes(midi);
    const gain = gateEnv(ctx, t, 0.09 / Math.sqrt(notes.length), 0.012, duration, 0.22);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3200;
    gain.connect(filter);
    for (const note of notes) {
      const body = ctx.createOscillator();
      body.type = 'sine';
      body.frequency.value = mtof(note);
      body.connect(gain);
      const sparkle = ctx.createOscillator();
      sparkle.type = 'triangle';
      sparkle.frequency.value = mtof(note) * 2;
      const sparkleGain = ctx.createGain();
      sparkleGain.gain.value = 0.22;
      sparkle.connect(sparkleGain).connect(gain);
      body.start(t);
      sparkle.start(t);
      body.stop(t + duration + 0.3);
      sparkle.stop(t + duration + 0.3);
    }
    route(ctx, rig, filter, { reverb: 0.12, delay: 0.05 });
  },

  /** Wide pad — detuned saws behind a slow filter, long attack. */
  pad(ctx, rig, t, midi, duration) {
    const notes = asNotes(midi);
    const gain = ctx.createGain();
    const peak = 0.05 / Math.sqrt(notes.length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.75);
    gain.gain.setValueAtTime(peak, t + Math.max(0.8, duration - 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + 1.1);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.linearRampToValueAtTime(1400, t + duration * 0.6);
    filter.frequency.linearRampToValueAtTime(700, t + duration + 1);
    filter.Q.value = 0.7;
    gain.connect(filter);
    for (const note of notes) {
      for (const detune of [-9, 9]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = mtof(note);
        osc.detune.value = detune;
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + duration + 1.2);
      }
    }
    route(ctx, rig, filter, { reverb: 0.42 });
  },

  /** Short pluck — for stabs and arpeggios. */
  pluck(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const gain = decayEnv(ctx, t, 0.14, 0.002, Math.min(0.35, duration + 0.1));
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, t);
    filter.frequency.exponentialRampToValueAtTime(900, t + 0.22);
    gain.connect(filter);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = mtof(note);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 0.5);
    route(ctx, rig, filter, { reverb: 0.2, delay: 0.2 });
  },

  /** Marimba / balafon — sine plus fourth harmonic. */
  marimba(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const gain = decayEnv(ctx, t, 0.16, 0.002, Math.min(0.6, 0.22 + duration));
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = mtof(note);
    osc.connect(gain);
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = mtof(note) * 4;
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.18;
    overtone.connect(overtoneGain).connect(gain);
    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.9);
    overtone.stop(t + 0.9);
    route(ctx, rig, gain, { reverb: 0.24, delay: 0.12, pan: 0.16 });
  },

  /** Bell — thin, long, sits at the back of the mix. */
  bell(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const gain = decayEnv(ctx, t, 0.075, 0.004, Math.min(3.4, duration + 1.2));
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = mtof(note);
    osc.connect(gain);
    const partial = ctx.createOscillator();
    partial.type = 'sine';
    partial.frequency.value = mtof(note) * 2.76;
    const partialGain = ctx.createGain();
    partialGain.gain.value = 0.3;
    partial.connect(partialGain).connect(gain);
    osc.start(t);
    partial.start(t);
    osc.stop(t + 3.6);
    partial.stop(t + 3.6);
    route(ctx, rig, gain, { reverb: 0.55, delay: 0.3, pan: 0.1 });
  },

  /** Brass pad for dub and reggae stabs. */
  brass(ctx, rig, t, midi, duration) {
    const notes = asNotes(midi);
    const gain = gateEnv(ctx, t, 0.075 / Math.sqrt(notes.length), 0.06, duration, 0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.linearRampToValueAtTime(2600, t + 0.12);
    filter.frequency.linearRampToValueAtTime(900, t + duration + 0.1);
    filter.Q.value = 1.1;
    gain.connect(filter);
    for (const note of notes) {
      for (const detune of [-5, 6]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = mtof(note);
        osc.detune.value = detune;
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + duration + 0.3);
      }
    }
    route(ctx, rig, filter, { reverb: 0.3, delay: 0.12 });
  },

  /** Melodica lead — triangle with a gentle vibrato. */
  melodica(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const frequency = mtof(note);
    const gain = gateEnv(ctx, t, 0.085, 0.04, duration, 0.12);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = frequency * 2;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.12;
    shimmer.connect(shimmerGain).connect(gain);
    osc.connect(gain);
    const vibrato = ctx.createOscillator();
    vibrato.type = 'sine';
    vibrato.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.value = 4;
    vibrato.connect(depth).connect(osc.detune);
    osc.start(t);
    shimmer.start(t);
    vibrato.start(t);
    osc.stop(t + duration + 0.25);
    shimmer.stop(t + duration + 0.25);
    vibrato.stop(t + duration + 0.25);
    route(ctx, rig, gain, { reverb: 0.28, delay: 0.22 });
  },

  /** Round sub bass with a soft filter sweep. */
  bass(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const frequency = mtof(note);
    const gain = gateEnv(ctx, t, 0.34, 0.006, duration, 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(170, t);
    filter.frequency.exponentialRampToValueAtTime(430, t + Math.min(0.22, duration * 0.5));
    filter.frequency.exponentialRampToValueAtTime(165, t + duration);
    filter.Q.value = 3;
    gain.connect(filter);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = frequency;
    sub.connect(gain);
    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = frequency;
    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.4;
    saw.connect(sawGain).connect(gain);
    sub.start(t);
    saw.start(t);
    sub.stop(t + duration + 0.25);
    saw.stop(t + duration + 0.25);
    route(ctx, rig, filter, { reverb: 0.04 });
  },

  /** Deep dub bass — sine with a drop of fifth, heavy low end. */
  dubBass(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const frequency = mtof(note);
    const gain = gateEnv(ctx, t, 0.4, 0.008, duration, 0.12);
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 1.8);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';
    gain.connect(shaper);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = frequency;
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.value = frequency * 2;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.12;
    sub.connect(gain);
    body.connect(bodyGain).connect(gain);
    sub.start(t);
    body.start(t);
    sub.stop(t + duration + 0.3);
    body.stop(t + duration + 0.3);
    route(ctx, rig, shaper, { reverb: 0.02 });
  },

  /** Reese bass for drum & bass — two detuned saws, moving filter. */
  reese(ctx, rig, t, midi, duration) {
    const note = asNotes(midi)[0];
    const frequency = mtof(note);
    const gain = gateEnv(ctx, t, 0.22, 0.02, duration, 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, t);
    filter.frequency.exponentialRampToValueAtTime(680, t + 0.18);
    filter.frequency.exponentialRampToValueAtTime(240, t + duration);
    filter.Q.value = 4;
    gain.connect(filter);
    for (const detune of [-16, 16]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = frequency;
      osc.detune.value = detune;
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + duration + 0.25);
    }
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = frequency;
    sub.connect(gain);
    sub.start(t);
    sub.stop(t + duration + 0.25);
    route(ctx, rig, filter, { reverb: 0.05 });
  },
};

/**
 * Every voice, with an optional sixth argument: 0..1 velocity.
 * Velocity is a 0..1 multiplier applied inside route(), so the timbre stays the
 * same and only the level changes — that is what makes a generated melody breathe.
 */
export const VOICES = {};
for (const [name, fn] of Object.entries(VOICE_DEFS)) {
  VOICES[name] = (ctx, rig, t, midi, duration, velocity = 1) => {
    const previous = velocityScale;
    velocityScale = velocity;
    try {
      fn(ctx, rig, t, midi, duration);
    } finally {
      velocityScale = previous;
    }
  };
}

export const DRUMS = {
  kick(ctx, rig, t, level = 1) {
    const gain = decayEnv(ctx, t, 0.85 * level, 0.002, 0.3);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.1);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 0.4);
    route(ctx, rig, gain, { reverb: 0.02 });
    const click = ctx.createBufferSource();
    click.buffer = noiseBuffer(ctx);
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 1800;
    const clickGain = decayEnv(ctx, t, 0.14 * level, 0.001, 0.028);
    click.connect(high).connect(clickGain);
    click.start(t);
    click.stop(t + 0.05);
    route(ctx, rig, clickGain);
  },

  snare(ctx, rig, t, level = 1) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1900;
    band.Q.value = 0.8;
    const gain = decayEnv(ctx, t, 0.26 * level, 0.001, 0.16);
    noise.connect(band).connect(gain);
    noise.start(t);
    noise.stop(t + 0.25);
    route(ctx, rig, gain, { reverb: 0.3 });
    const tone = ctx.createOscillator();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(215, t);
    tone.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const toneGain = decayEnv(ctx, t, 0.14 * level, 0.001, 0.1);
    tone.connect(toneGain);
    tone.start(t);
    tone.stop(t + 0.14);
    route(ctx, rig, toneGain, { reverb: 0.18 });
  },

  rim(ctx, rig, t, level = 1) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 2600;
    const gain = decayEnv(ctx, t, 0.2 * level, 0.001, 0.05);
    noise.connect(high).connect(gain);
    noise.start(t);
    noise.stop(t + 0.08);
    route(ctx, rig, gain, { reverb: 0.22, delay: 0.26 });
    const blip = ctx.createOscillator();
    blip.type = 'square';
    blip.frequency.value = 1650;
    const blipGain = decayEnv(ctx, t, 0.05 * level, 0.001, 0.03);
    blip.connect(blipGain);
    blip.start(t);
    blip.stop(t + 0.06);
    route(ctx, rig, blipGain, { delay: 0.2 });
  },

  hat(ctx, rig, t, level = 1) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 7600;
    const gain = decayEnv(ctx, t, 0.09 * level, 0.001, 0.045);
    noise.connect(high).connect(gain);
    noise.start(t);
    noise.stop(t + 0.07);
    route(ctx, rig, gain, { pan: 0.18 });
  },

  openhat(ctx, rig, t, level = 1) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 6800;
    const gain = decayEnv(ctx, t, 0.08 * level, 0.002, 0.26);
    noise.connect(high).connect(gain);
    noise.start(t);
    noise.stop(t + 0.32);
    route(ctx, rig, gain, { pan: 0.24 });
  },

  shaker(ctx, rig, t, level = 1) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 6400;
    band.Q.value = 1.4;
    const gain = decayEnv(ctx, t, 0.055 * level, 0.008, 0.07);
    noise.connect(band).connect(gain);
    noise.start(t);
    noise.stop(t + 0.1);
    route(ctx, rig, gain, { pan: -0.2 });
  },

  clap(ctx, rig, t, level = 1) {
    for (let burst = 0; burst < 3; burst++) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer(ctx);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1250;
      band.Q.value = 1.1;
      const gain = decayEnv(ctx, t + burst * 0.011, 0.12 * level, 0.001, 0.09);
      noise.connect(band).connect(gain);
      noise.start(t + burst * 0.011);
      noise.stop(t + burst * 0.011 + 0.12);
      route(ctx, rig, gain, { reverb: 0.32 });
    }
  },

  timpani(ctx, rig, t, level = 1) {
    const gain = decayEnv(ctx, t, 0.5 * level, 0.004, 1.5);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.6);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 1.8);
    route(ctx, rig, gain, { reverb: 0.5 });
  },
};

/* ------------------------------------------------------------------- beds --- */

/** Lo-fi vinyl crackle, held for as long as the piece plays. */
export function vinylBed(ctx, rig) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  const high = ctx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 1400;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 5200;
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.gain.linearRampToValueAtTime(0.022, ctx.currentTime + 0.4);
  source.connect(high).connect(low).connect(gain).connect(rig.master);
  source.start();
  return () => {
    try {
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    } catch {
      /* context already closed */
    }
    window.setTimeout(() => {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    }, 400);
  };
}
