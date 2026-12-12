// The composer.
//
// Two jobs:
//   1. Humanise a fixed arrangement — micro-timing, velocity and ghost notes,
//      all derived from a seed so the same bars render identically offline.
//   2. Generate a melody that actually follows the chords, instead of replaying
//      the same eight notes on every loop.

import { rng, noise } from './random.js';

/**
 * Scale degree for a chord, counting up from the track root.
 * One degree is one step of the scale, and `octave` shifts the whole thing — the
 * octave must be applied once, at the end, or the melody lands a fifth away
 * from its own chords.
 */
const degreeToMidi = (track, degree, octave = 0) => {
  const steps = track.stepsScale;
  const n = degree - 1;
  const index = ((n % steps.length) + steps.length) % steps.length;
  const octaves = Math.floor(n / steps.length);
  return track.root + steps[index] + octaves * 12 + octave * 12;
};

/* --------------------------------------------------------------- humanising --- */

/**
 * Timing nudge in seconds. Drums stay tighter than melodic parts, and the
 * amount follows the track's swing so a lazy lo-fi beat breathes while drum &
 * bass stays on the grid.
 *
 * @returns {number} offset to add to the scheduled time
 */
export function humaniseTime(track, seed, step, lane = 'melody') {
  const feel = track.humanise ?? 1;
  if (!feel) return 0;
  const stepTime = 60 / track.bpm / 4;
  const tight = lane === 'drums' ? 0.012 : lane === 'bass' ? 0.016 : 0.026;
  const jitter = (noise(seed, step, lane.length + step * 7) - 0.5) * 2 * tight * stepTime * feel;
  return jitter;
}

/**
 * Velocity multiplier: accent on the downbeat, a little push before the bar
 * ends, and a small random drift so no two hits are identical.
 */
export function humaniseLevel(track, seed, step, level, lane = 'drums') {
  const feel = track.humanise ?? 1;
  if (!feel) return level;
  const local = step % 16;
  const accent = local === 0 ? 1.08 : local === 8 ? 1.04 : local % 4 === 0 ? 1.02 : 1;
  const drift = 1 + (noise(seed, step, 41, lane.length) - 0.5) * 0.16 * feel;
  return Math.max(0.05, Math.min(1.35, level * accent * drift));
}

/** Should a ghost note appear on this step? A quarter of the empty offbeats. */
export function ghostNote(track, seed, step) {
  const feel = track.humanise ?? 1;
  if (!feel) return false;
  const local = step % 16;
  if (local % 2 === 0) return false; // ghosts live on the offbeats only
  return noise(seed, step, 97) < 0.24 * feel;
}

/* ---------------------------------------------------------------- the melody --- */

/**
 * Chord currently sounding at `step`, as { degree, start, length }.
 *
 * Chord starts are 1-based in tracks.js (step 1 = the first sixteenth), the same
 * convention the sequencer uses when it fires a chord. Comparing them as 0-based
 * would make the very first chord unreachable, and the whole first bar would
 * fall back to degree 1.
 */
export function chordAt(track, step) {
  const bar = (step % track.steps) + 1;
  let current = { degree: 1, start: 0, length: track.steps };
  for (const [start, length, degree = 1] of track.chords ?? []) {
    if (start <= bar) current = { degree, start: start - 1, length };
  }
  return current;
}

/** How long the note starting here can last without running into the next one. */
const roomToBreathe = (notes, start, steps) => {
  let gap = steps;
  for (const note of notes) {
    let delta = note.start - start;
    if (delta <= 0) delta += steps;
    if (delta < gap) gap = delta;
  }
  return Math.max(1, gap);
};

/**
 * Builds one bar of melody over the chord progression.
 *
 * Rules a human would recognise:
 *  - strong beats get chord tones, weak beats get passing notes
 *  - the line tends to step, sometimes leaps, and never repeats the same
 *    pitch more than twice in a row
 *  - it ends the bar on a chord tone
 *  - rhythm is chosen first (rests included), so phrases breathe instead of
 *    filling every sixteenth
 *
 * @returns {Array<{midi:number,start:number,length:number,velocity:number}>}
 */
export function generateMelody(track, seed, { octave = 1, density = 0.7, bars = 1 } = {}) {
  const random = rng(seed);
  const steps = track.steps;
  const chords = track.chords ?? [[1, steps, 1]];
  const notes = [];

  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * steps;
    // rhythm pass: which sixteenths get a note
    let cursor = 0;
    while (cursor < steps) {
      const beat = cursor % 4;
      const chord = chordAt(track, barStart + cursor);
      // strong positions (1 and 3) are likelier to speak
      const chance = (beat === 0 ? 0.92 : beat === 2 ? 0.78 : 0.42) * density;
      if (random() < chance) {
        const length = random() < 0.28 ? 2 : 1;
        while (cursor + length > steps) cursor -= 1;
        notes.push({ start: barStart + cursor, length, degree: chord.degree, strong: beat % 2 === 0 });
      }
      cursor += random() < 0.22 ? 2 : 1; // occasional eighth-value rests
    }
  }

  // pitch pass: walk the scale over those rhythm slots
  let previous = null;
  let repeat = 0;
  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    const chord = chordAt(track, note.start);
    // a triad built on the chord root: root, third, fifth — offsets 0, 2, 4
    // of the scale. Starting at 1 here would build the chord from its third and
    // put every "chord tone" a sixth away from the actual harmony.
    const chordTones = [0, 2, 4].map((offset) => ((chord.degree - 1 + offset) % 7) + 1);
    const passing = [2, 4, 6, 7].filter((degree) => !chordTones.includes(degree));

    // harmony is not a suggestion: the strongest slots always land on a chord
    // tone, and stepwise motion is only allowed between two chord tones
    const mustBeChordTone = note.strong || i === notes.length - 1;
    let degree;
    if (mustBeChordTone) {
      degree = chordTones[Math.floor(random() * chordTones.length)];
      if (i === notes.length - 1 && random() < 0.62) degree = chord.degree;
    } else if (previous !== null && random() < 0.62) {
      // step away from the previous note, then snap back into the chord
      const direction = random() < 0.5 ? -1 : 1;
      degree = previous + direction;
    } else {
      degree = passing[Math.floor(random() * passing.length)];
    }

    // never more than two of the same pitch in a row
    if (previous !== null && degree === previous) {
      repeat += 1;
      if (repeat > 1) degree = previous + (random() < 0.5 ? 1 : -1);
    } else {
      repeat = 0;
    }

    // keep it inside a singable range, two octaves around the track root
    let midi = degreeToMidi(track, ((degree - 1) % 7 + 7) % 7 + 1, octave);
    const high = degreeToMidi(track, 1, octave + 2);
    while (midi > high) midi -= 12;
    while (midi < degreeToMidi(track, 1, octave)) midi += 12;

    note.midi = midi;
    note.velocity = note.strong ? 0.95 : 0.62 + random() * 0.22;
    note.length = Math.min(note.length, roomToBreathe(notes, note.start, steps * bars));
    previous = degree;
  }

  return notes;
}

/* ----------------------------------------------------------- counter-melody --- */

/**
 * A sparse answer line: roots and fifths, placed only where the melody rests.
 * Sounds like a second musician listening to the first instead of doubling it.
 */
export function generateCounter(track, melody, seed, { octave = -1 } = {}) {
  const random = rng(seed ^ 0x5bf03635);
  const steps = track.steps;
  const busy = new Set();
  for (const note of melody) {
    for (let i = 0; i < note.length; i++) busy.add((note.start + i) % steps);
  }
  const out = [];
  for (let step = 0; step < steps; step += 2) {
    if (busy.has(step)) continue;
    if (random() > 0.34) continue;
    const chord = chordAt(track, step);
    const degree = random() < 0.7 ? chord.degree : chord.degree + 2;
    out.push({
      midi: degreeToMidi(track, ((degree - 1) % 7 + 7) % 7 + 1, octave),
      start: step,
      length: 2,
      velocity: 0.55,
    });
  }
  return out;
}
