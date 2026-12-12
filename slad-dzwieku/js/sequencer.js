// The sequencer.
//
// Schedules one step at a time through the Web Audio clock — setTimeout only
// nudges the scheduler, every note is booked with an exact AudioContext time.
// Timing therefore survives tab throttling, and the exact same code renders
// offline for the WAV export.

import { VOICES, DRUMS, vinylBed, deterministicReverb as deterministicReverbNode } from './instruments.js';
import { TRACK_BY_ID } from './tracks.js';
import {
  humaniseTime,
  humaniseLevel,
  ghostNote,
  generateMelody,
  generateCounter,
} from './composer.js';
import { newSeed, rng, noise } from './random.js';

const STEPS_PER_BEAT = 4;

/**
 * Master chain: track bus → compressor → limiter → destination, with a shared
 * reverb and a tempo-synced delay. The delay time is set per track.
 */
/**
 * @param {BaseAudioContext} ctx
 * @param {{deterministicReverb?: boolean}} [options] offline renders pass true so
 *   two exports of the same seed are byte-identical
 */
export async function createRig(ctx, { deterministicReverb = false } = {}) {
  const master = ctx.createGain();
  master.gain.value = 0.78;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 22;
  compressor.ratio.value = 3.2;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.22;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;

  const { impulse } = await import('./instruments.js');

  // A convolver sounds better live but is randomised per render, so exports use
  // a delay-line reverb instead and stay reproducible.
  let reverb;
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.55;
  if (deterministicReverb) {
    const plate = deterministicReverbNode(ctx);
    reverb = plate.input;
    plate.output.connect(reverbGain).connect(compressor);
  } else {
    reverb = ctx.createConvolver();
    reverb.buffer = impulse(ctx, 2.6);
    reverb.connect(reverbGain).connect(compressor);
  }

  const delay = ctx.createDelay(2);
  const feedback = ctx.createGain();
  feedback.gain.value = 0.32;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 2600;
  delay.connect(tone);
  tone.connect(feedback);
  feedback.connect(delay);
  tone.connect(compressor);

  // The limiter is a compressor, not a brickwall: a 2 ms attack lets kick
  // transients through, so a handful of samples per export used to hit full
  // scale and hard-clip. A soft-clip curve right after it rounds those peaks
  // off instead of shaving them into digital fizz.
  const safety = ctx.createWaveShaper();
  const curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = (Math.tanh(x * 1.35) / Math.tanh(1.35)) * 0.985;
  }
  safety.curve = curve;
  safety.oversample = '2x';

  master.connect(compressor).connect(limiter).connect(safety).connect(ctx.destination);

  // Parallel tap used by the video recorder; silent until something listens.
  // OfflineAudioContext has no media streams, so the WAV export skips it.
  const recordDest = typeof ctx.createMediaStreamDestination === 'function'
    ? ctx.createMediaStreamDestination()
    : null;
  if (recordDest) safety.connect(recordDest);

  return { master, reverb, delay, compressor, limiter, recordDest,
    // Chain the master through a node that already ends at the destination,
    // so the WAV export can insert its own fade without a second destination.
    reconnect(node) {
      master.disconnect();
      master.connect(node);
    } };
}

/** Sets the delay to a dotted 8th of the current track's tempo. */
export function alignDelay(rig, bpm) {
  const beat = 60 / bpm;
  try {
    rig.delay.delayTime.setValueAtTime(beat * 0.75, rig.delay.context.currentTime);
  } catch {
    /* offline context may need a plain value */
    rig.delay.delayTime.value = beat * 0.75;
  }
}

/** Chord notes for a scale degree, voiced an octave above the bass. */
export function chordNotes(track, degree) {
  const steps = track.stepsScale;
  const root = track.root;
  const shift = (i) => {
    const n = degree - 1 + i;
    const index = ((n % steps.length) + steps.length) % steps.length;
    const octave = Math.floor(n / steps.length);
    return root + steps[index] + octave * 12;
  };
  return [0, 2, 4].map((i) => shift(i) + 12);
}

/**
 * A playing piece of music. `onStep` fires for every scheduled 16th so the
 * visualiser can flash in time with the actual groove.
 */
export class Player {
  /**
   * @param {object} options
   * @param {number} [options.seed]  groove seed; pass one to reproduce a take exactly
   * @param {boolean} [options.improvise=true] generate the melody instead of replaying it
   * @param {boolean} [options.vary=true] swap the quieter parts with a varied version
   */
  constructor(ctx, rig, trackId, { onStep, seed, improvise = true, vary = true } = {}) {
    this.ctx = ctx;
    this.rig = rig;
    this.track = TRACK_BY_ID[trackId] ?? TRACK_BY_ID.roots;
    this.onStep = onStep;
    this.step = 0;
    this.timer = null;
    this.playing = false;
    this.stopBed = null;
    this.stepTime = 60 / this.track.bpm / STEPS_PER_BEAT;
    this.seed = seed ?? newSeed();
    this.improvise = improvise;
    this.vary = vary;
    alignDelay(rig, this.track.bpm);
    this.setSeed(this.seed);
  }

  /** Rebuilds the generated lines for a seed. Same seed → identical bars. */
  setSeed(seed) {
    this.seed = seed >>> 0;
    const track = this.track;
    if (this.improvise && track.lead) {
      // two bars so the phrase has an answer, then the second bar is the variation
      this.lead = generateMelody(track, this.seed, { octave: 1, bars: 2 });
      this.counter = generateCounter(track, this.lead, this.seed, { octave: 0 });
    } else {
      this.lead = track.lead ?? [];
      this.counter = [];
    }
    if (this.vary && track.arp) {
      // keep the shape, drop a few notes so repeats are not identical
      const random = rng(this.seed ^ 0x9d2c5680);
      this.arp = (track.arp ?? []).filter(() => random() > 0.18);
    } else {
      this.arp = track.arp ?? [];
    }
  }

  start(at = this.ctx.currentTime + 0.1) {
    if (this.playing) return;
    this.playing = true;
    this.nextTime = at;
    if (this.track.bed === 'vinyl') this.stopBed = vinylBed(this.ctx, this.rig);
    this.timer = window.setInterval(() => this.pump(), 40);
    this.pump();
  }

  pump() {
    if (!this.playing) return;
    const horizon = this.ctx.currentTime + 0.3;
    while (this.nextTime < horizon) {
      this.schedule(this.step, this.nextTime);
      this.nextTime += this.stepTime;
      this.step = (this.step + 1) % this.track.steps;
    }
  }

  schedule(step, time) {
    const track = this.track;
    const bar = Math.floor(step / 16);
    const local = step % 16;
    const swing = local % 2 ? this.stepTime * (track.swing ?? 0) : 0;
    const at = time + swing;

    // drums — timing and velocity drift so the groove is not a grid
    let firstLane = true;
    for (const [name, hits] of Object.entries(track.drums ?? {})) {
      const drum = DRUMS[name];
      if (!drum) continue;
      for (const [hitStep, level] of hits) {
        if (hitStep % 16 !== local) continue;
        const accent = bar % 4 === 3 && local === 14 ? 1.15 : 1;
        const when = at + humaniseTime(track, this.seed, step, 'drums');
        const how = humaniseLevel(track, this.seed, step, Math.min(1.3, level * accent), 'drums');
        drum(this.ctx, this.rig, Math.max(0, when), how);
      }
      // Ghost note on an empty offbeat — once per step, never per instrument.
      // It sits inside the loop on purpose so `name` is not the deciding factor:
      // a seed must always produce the same ghost, on the same drum.
      if (firstLane && (name === 'snare' || name === 'clap' || name === 'hat') && ghostNote(track, this.seed, step)) {
        const ghost = DRUMS[noise(this.seed, step, 13) < 0.5 ? 'hat' : 'rim'];
        const level = 0.14 + noise(this.seed, step, 29) * 0.1;
        if (ghost) ghost(this.ctx, this.rig, at, level);
        firstLane = false;
      }
    }

    // chord comp, held for the length of the chord
    for (const entry of track.chords ?? []) {
      const [start, length, degree = 1] = entry;
      if ((start - 1) % track.steps !== step) continue;
      VOICES[track.comp](this.ctx, this.rig, time, chordNotes(track, degree), length * this.stepTime);
    }

    // bass
    for (const note of track.bass ?? []) {
      if (note.start !== local || note.midi === null) continue;
      const when = at + humaniseTime(track, this.seed, step, 'bass');
      VOICES[track.bassVoice](this.ctx, this.rig, Math.max(0, when), note.midi, note.length * this.stepTime * 0.92);
    }

    // the generated melody: two bars, played twice, with the second pass softer
    for (const note of this.lead ?? []) {
      if ((note.start % track.steps) !== (step % track.steps)) continue;
      const when = at + humaniseTime(track, this.seed, step, 'melody');
      const soft = note.start >= track.steps ? 0.78 : 1;
      VOICES[track.leadVoice](this.ctx, this.rig, Math.max(0, when), note.midi, note.length * this.stepTime, (note.velocity ?? 1) * soft);
    }

    // counter-melody only where the lead rests
    for (const note of this.counter ?? []) {
      if (note.start !== local) continue;
      VOICES.bell(this.ctx, this.rig, at, note.midi, note.length * this.stepTime * 1.4);
    }

    // arpeggio
    for (const note of this.arp ?? []) {
      if (note.start !== local || note.midi === null) continue;
      VOICES.pluck(this.ctx, this.rig, at, note.midi, note.length * this.stepTime);
    }

    if (typeof this.onStep === 'function') this.onStep({ step, time: at, bar, local });
  }

  stop() {
    this.playing = false;
    window.clearInterval(this.timer);
    if (this.stopBed) {
      this.stopBed();
      this.stopBed = null;
    }
  }
}
