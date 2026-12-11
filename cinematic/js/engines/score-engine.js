// Score engine — a two-layer dynamic score that follows the tension the story
// already measures. No new state: calm and tension stems are mixed from the
// situation level, ducked under narration, and faded out at the ending card.

export const SCORE_MIX = {
  1: { calm: 1, tense: 0 },
  2: { calm: 0.85, tense: 0.15 },
  3: { calm: 0.5, tense: 0.5 },
  4: { calm: 0.2, tense: 0.8 },
  5: { calm: 0, tense: 1 },
};

export function resolveScore(world, state, situation) {
  const level = Math.max(1, Math.min(5, situation?.tension?.level || 1));
  const finished = Boolean(state?.flags?.story_complete);
  const mix = finished ? { calm: 0, tense: 0 } : SCORE_MIX[level] || SCORE_MIX[1];
  return { level, finished, calm: mix.calm, tense: mix.tense };
}

// Narration has priority, but only to a point: a cinematic score that vanishes
// for the whole mission is not a score. While the lektor speaks the mix sits at
// 55%, and returns to full level the moment narration stops.
export const NARRATION_MIX = 0.55;

export class ScoreEngine {
  constructor({ createAudio = src => new Audio(src), volume = 0.12, fadeMs = 1700, stepSize = 0.02 } = {}) {
    this.createAudio = createAudio;
    this.volume = volume;
    this.stepSize = Math.max(0.004, stepSize);
    this.tracks = new Map();
    this.targets = { calm: 0, tense: 0 };
    this.mix = { calm: 0, tense: 0 };
    this.enabled = false;
    this.ducked = false;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (!this.enabled) this.pause();
    else this.applyTargets();
  }

  play(mix) {
    this.mix = { calm: mix?.calm || 0, tense: mix?.tense || 0 };
    this.applyTargets();
    if (this.enabled) for (const name of ['calm', 'tense']) if ((this.targets[name] || 0) > 0.001) this.start(name);
  }

  // duck = narration is speaking; this is a mix change, not a mute.
  duck(value) {
    const next = Boolean(value);
    if (next === this.ducked) return false;
    this.ducked = next;
    this.applyTargets();
    return true;
  }

  applyTargets() {
    const factor = this.ducked ? NARRATION_MIX : 1;
    this.targets = {
      calm: this.mix.calm * this.volume * factor,
      tense: this.mix.tense * this.volume * factor,
    };
  }

  track(name) {
    if (!this.tracks.has(name)) {
      const audio = this.createAudio(name);
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = 0;
      this.tracks.set(name, audio);
    }
    return this.tracks.get(name);
  }

  start(name) {
    const audio = this.track(name);
    if (!audio.paused) return;
    try {
      const result = audio.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch { /* autoplay refusal — the next gesture retries */ }
  }

  // Called by the app on a short interval: one small step per stem, so the mix
  // glides instead of jumping, and silent stems stop instead of burning CPU.
  tick() {
    let moving = false;
    for (const name of ['calm', 'tense']) {
      const audio = this.tracks.get(name);
      if (!audio) continue;
      const target = this.targets[name] || 0;
      const current = Number(audio.volume) || 0;
      const delta = target - current;
      if (Math.abs(delta) > 0.003) {
        audio.volume = Math.min(1, Math.max(0, current + Math.sign(delta) * Math.min(Math.abs(delta), this.stepSize)));
        moving = true;
      } else if (current !== target) {
        audio.volume = target;
      }
      if (target === 0 && (Number(audio.volume) || 0) === 0 && !audio.paused) audio.pause();
    }
    return moving;
  }

  pause() {
    for (const audio of this.tracks.values()) { try { audio.pause(); } catch { /* ignore */ } }
  }

  resume() {
    if (!this.enabled) return false;
    for (const name of ['calm', 'tense']) if ((this.targets[name] || 0) > 0.001) this.start(name);
    return true;
  }
}
