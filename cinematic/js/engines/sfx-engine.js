// Soundscape engine — the scene gets a quiet bed and a single cue, nothing more.
//
// Cues are resolved from the story state (never from timers), so the same scene
// always sounds the same. Playback is opt-out: a preference switch silences the
// whole bus, and nothing starts before the player presses "Rozpocznij opowieść".

// previousTension === null means "first scene of the session" — no cue yet.
export function resolveCue(world, state, mission, scene, situation, previousTension = null) {
  const sound = world.soundscape || {};
  const ambient = sound.byMission?.[state.missionId] || sound.base || '';
  let sting = '';
  if (previousTension === null) {
    sting = '';
  } else if (situation && situation.tension.level > previousTension) {
    sting = sound.tensionCue || '';
  } else if (scene?.inspect && !state.flags?.[scene.inspect.flag]) {
    sting = sound.inspectCue || '';
  }
  return { ambient, sting };
}

export class SfxEngine {
  constructor({ createAudio = src => new Audio(src), volume = 0.16 } = {}) {
    this.createAudio = createAudio;
    this.volume = volume;
    this.tracks = new Map();
    this.enabled = false;
    this.ambientName = '';
  }

  track(name) {
    if (!this.tracks.has(name)) {
      const audio = this.createAudio(name);
      audio.preload = 'none';
      this.tracks.set(name, audio);
    }
    return this.tracks.get(name);
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (!this.enabled) this.stopAll();
  }

  ambient(name) {
    if (!this.enabled || !name) return false;
    if (this.ambientName === name) return true;
    if (this.ambientName) this.tracks.get(this.ambientName)?.pause();
    const audio = this.track(name);
    audio.loop = true;
    audio.volume = this.volume;
    this.play(audio);
    this.ambientName = name;
    return true;
  }

  sting(name) {
    if (!this.enabled || !name) return false;
    const audio = this.track(name);
    audio.loop = false;
    audio.volume = Math.min(1, this.volume * 1.7);
    try { audio.currentTime = 0; } catch { /* some browsers refuse before metadata */ }
    this.play(audio);
    return true;
  }

  pause() {
    for (const audio of this.tracks.values()) audio.pause();
  }

  resume() {
    if (!this.enabled || !this.ambientName) return false;
    this.play(this.tracks.get(this.ambientName));
    return true;
  }

  stopAll() {
    for (const audio of this.tracks.values()) { try { audio.pause(); } catch { /* ignore */ } }
    this.ambientName = '';
  }

  play(audio) {
    if (!audio) return;
    try {
      const result = audio.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch { /* autoplay refusal is not an error we can fix here */ }
  }
}
