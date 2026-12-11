// UI sounds — the small foley layer under the interface.
//
// The film already has an ambience (rain, lamp, city) and two score layers. What it did
// not have is the sound of *touching* the interface: a drawer sliding, a page turning in
// the journal, a pencil when a deduction is confirmed, wet footsteps when a mission
// starts. Those four recordings exist in the repository and cost 133 kB in total.
//
// Rules that keep it from becoming noise:
//   • it obeys the same SFX switch as the ambience — one toggle, no second volume knob,
//   • it never plays closer than `gap` milliseconds to the previous cue, so a fast
//     keyboard user opening three drawers hears one door, not three overlapping ones,
//   • one Audio element per cue, reused: no instance leak on repeated clicks,
//   • silence is the default when anything is unknown — an unrecognised action does
//     nothing instead of guessing.
//
// The engine is pure logic around an injected `createAudio`, so the tests can count plays
// without a browser.

export const UI_CUES = {
  drawer: 'door-slide.mp3',
  paper: 'paper-turn.mp3',
  pencil: 'pencil-scratch.mp3',
  steps: 'footsteps-wet.mp3',
};

// What a cue *means*, so documentation and tests can talk about behaviour, not filenames.
export const CUE_MEANING = {
  drawer: 'panel albo szuflada otwiera się',
  paper: 'kartka w dzienniku — zmiana zakładki, wybór tropu',
  pencil: 'potwierdzenie dedukcji',
  steps: 'nowa misja — wejście w teren',
};

export function cueFor(action) {
  return Object.prototype.hasOwnProperty.call(UI_CUES, action) ? UI_CUES[action] : null;
}

export function knownActions() {
  return Object.keys(UI_CUES);
}

export class UiSoundEngine {
  constructor({
    createAudio = src => new Audio(src),
    volume = 0.3,
    gap = 140,
    now = () => Date.now(),
  } = {}) {
    this.createAudio = createAudio;
    this.volume = volume;
    this.gap = gap;
    this.now = now;
    this.enabled = true;
    // Throttling is per cue, not global: a page turn must not swallow a door.
    this.lastByCue = new Map();
    this.tracks = new Map();
    this.plays = 0;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (!this.enabled) this.stop();
  }

  // A missing or broken element must never break the interaction it decorates.
  track(cue) {
    if (!this.tracks.has(cue)) {
      try {
        const audio = this.createAudio(cue);
        audio.volume = this.volume;
        audio.preload = 'auto';
        this.tracks.set(cue, audio);
      } catch {
        return null;
      }
    }
    return this.tracks.get(cue);
  }

  // Returns { cue, played, reason } — the reason is what the tests and the console use.
  play(action) {
    const cue = cueFor(action);
    if (!cue) return { cue: null, played: false, reason: 'unknown' };
    if (!this.enabled) return { cue, played: false, reason: 'disabled' };
    const moment = this.now();
    const last = this.lastByCue.get(cue) ?? -Infinity;
    if (moment - last < this.gap) return { cue, played: false, reason: 'throttled' };
    this.lastByCue.set(cue, moment);
    const audio = this.track(cue);
    if (!audio) return { cue, played: false, reason: 'blocked' };
    try {
      audio.currentTime = 0;
      const result = audio.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch {
      return { cue, played: false, reason: 'blocked' };
    }
    this.plays += 1;
    return { cue, played: true, reason: 'ok' };
  }

  stop() {
    for (const audio of this.tracks.values()) {
      try { audio.pause(); audio.currentTime = 0; } catch { /* a dead element is fine */ }
    }
  }
}
