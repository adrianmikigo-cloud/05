// The sequencer.
//
// Schedules one step at a time through the Web Audio clock — setTimeout only
// nudges the scheduler, every note is booked with an exact AudioContext time.
// Timing therefore survives tab throttling, and the exact same code renders
// offline for the WAV export.

import { VOICES, DRUMS, vinylBed } from './instruments.js';
import { TRACK_BY_ID } from './tracks.js';

const STEPS_PER_BEAT = 4;

/**
 * Master chain: track bus → compressor → limiter → destination, with a shared
 * reverb and a tempo-synced delay. The delay time is set per track.
 */
export async function createRig(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0.9;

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

  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 2.6);
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.55;
  reverb.connect(reverbGain).connect(compressor);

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

  master.connect(compressor).connect(limiter).connect(ctx.destination);

  // Parallel tap used by the video recorder; silent until something listens.
  const recordDest = ctx.createMediaStreamDestination();
  limiter.connect(recordDest);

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
  constructor(ctx, rig, trackId, { onStep } = {}) {
    this.ctx = ctx;
    this.rig = rig;
    this.track = TRACK_BY_ID[trackId] ?? TRACK_BY_ID.roots;
    this.onStep = onStep;
    this.step = 0;
    this.timer = null;
    this.playing = false;
    this.stopBed = null;
    this.stepTime = 60 / this.track.bpm / STEPS_PER_BEAT;
    alignDelay(rig, this.track.bpm);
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

    // drums
    for (const [name, hits] of Object.entries(track.drums ?? {})) {
      const drum = DRUMS[name];
      if (!drum) continue;
      for (const [hitStep, level] of hits) {
        if (hitStep % 16 !== local) continue;
        const accent = bar % 4 === 3 && local === 14 ? 1.15 : 1;
        drum(this.ctx, this.rig, at, Math.min(1.3, level * accent));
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
      VOICES[track.bassVoice](this.ctx, this.rig, at, note.midi, note.length * this.stepTime * 0.92);
    }

    // lead melody — the last bar drops the melody an octave for a fuller loop
    for (const note of track.lead ?? []) {
      if (note.start !== local || note.midi === null) continue;
      const lift = bar >= 2 && bar % 4 === 3 ? 12 : 0;
      VOICES[track.leadVoice](this.ctx, this.rig, at, note.midi + lift, note.length * this.stepTime);
    }

    // arpeggio
    for (const note of track.arp ?? []) {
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
