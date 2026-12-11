// Narration — who reads the story, and in which voice.
//
// Until now a mission carried one recording (`book02/audio/game-*.mp3`) for several
// scenes, so the same voice described the tram stop and the confession. This engine adds a
// per-scene source: a short clip for each scene's own text, recorded with a chosen voice.
//
// Two honest states, no third:
//   • a scene has a clip → the lektor reads exactly that scene,
//   • a scene has no clip → the mission recording plays, and the code says so
//     (`reason: 'fallback'`), so nothing pretends a missing line was voiced.
//
// The preference has three values, and 'off' really means off: no clip, no mission audio,
// no clever autoplay.

export const NARRATION_VOICE = {
  id: 'voice-11',
  label: 'lektor AI · voice-11',
  recorded: '2026-12-09',
  note: 'Wybrany w przesłuchaniu, zarejestrowany w sesji roboczej; identyfikator głosu nie przenosi się między sesjami. Obsada żyje w cinematic/voice/cast.json.',
};

// The cast lives in cinematic/voice/cast.json and the line sheet is generated from data.js by
// `node tools/voice-cast.mjs script narrator` — this map stays the runtime view, kept short.
//
// Scene id → clip. Only scenes that actually have a file are listed; the test compares
// this map with the disk in both directions, so a missing file fails the build instead of
// silently degrading in production.
export const SCENE_NARRATION = {
  'intro-1': 'scene-01-intro-1.mp3',
  'intro-2': 'scene-02-intro-2.mp3',
  'intro-choice': 'scene-03-intro-choice.mp3',
  'archive-1': 'scene-04-archive-1.mp3',
  'archive-2': 'scene-05-archive-2.mp3',
  'depot-1': 'scene-06-depot-1.mp3',
  'depot-2': 'scene-07-depot-2.mp3',
  'depot-choice': 'scene-08-depot-choice.mp3',
  'cipher-1': 'scene-09-cipher-1.mp3',
  'cipher-choice': 'scene-10-cipher-choice.mp3',
  'dawn-1': 'scene-11-dawn-1.mp3',
  'dawn-choice': 'scene-12-dawn-choice.mp3',
};

// ── Głosy postaci ───────────────────────────────────────────────────────────
// Character lines are a second audio layer: the narrator reads the scene, then the
// character answers in their own voice. Same honesty rule as narration — if the line has no
// recording, nothing plays and the reason says why (`no-clip`, `uncast`).
//
// Keys are scene ids; `#v1`, `#v2`… mean a conditional variant of the same line, because only
// one variant is ever shown, so only one is ever heard.
export const DIALOGUE_CAST = {
  ZOSIA: { role: 'zosia', actor: 'voice-13', files: {
    'intro-2': 'zosia-intro-2.mp3',
    'cipher-1': 'zosia-cipher-1.mp3',
    'cipher-choice': 'zosia-cipher-choice.mp3',
    'dawn-1': 'zosia-dawn-1.mp3',
    'dawn-choice': 'zosia-dawn-choice.mp3',
    'cipher-1#v1': 'zosia-cipher-1-v1.mp3',
    'cipher-1#v2': 'zosia-cipher-1-v2.mp3',
    'cipher-choice#v1': 'zosia-cipher-choice-v1.mp3',
    'dawn-1#v1': 'zosia-dawn-1-v1.mp3',
    'dawn-1#v2': 'zosia-dawn-1-v2.mp3',
    'dawn-1#v5': 'zosia-dawn-1-v5.mp3',
  } },
  ANTEK: { role: 'antek', actor: 'voice-09', files: {
    'intro-choice': 'antek-intro-choice.mp3',
    'depot-2': 'antek-depot-2.mp3',
  } },
  HALINA: { role: 'halina', actor: 'voice-14', files: {
    'archive-1': 'halina-archive-1.mp3',
    'archive-2': 'halina-archive-2.mp3',
    'dawn-1#v3': 'halina-dawn-1-v3.mp3',
    'dawn-choice#v1': 'halina-dawn-choice-v1.mp3',
    'archive-1#v1': 'halina-archive-1-v1.mp3',
    'archive-1#v2': 'halina-archive-1-v2.mp3',
    'archive-2#v1': 'halina-archive-2-v1.mp3',
  } },
  KUBA: { role: 'kuba', actor: 'voice-12', files: {
    'depot-1': 'kuba-depot-1.mp3',
    'dawn-1#v4': 'kuba-dawn-1-v4.mp3',
    'dawn-choice#v2': 'kuba-dawn-choice-v2.mp3',
  } },
};

export function dialogueKey(sceneId, variantIndex = 0) {
  return variantIndex > 0 ? `${sceneId}#v${variantIndex}` : sceneId;
}

export function dialogueFile(speaker, sceneId, variantIndex = 0) {
  const entry = DIALOGUE_CAST[String(speaker || '').toUpperCase()];
  return entry?.files?.[dialogueKey(sceneId, variantIndex)] || null;
}

export function resolveDialogueAudio({ preference, speaker, sceneId, variantIndex = 0 }) {
  const who = String(speaker || '').toUpperCase();
  if (!who) return { kind: 'silent', file: '', speaker: '', reason: 'no-dialogue' };
  if (normalisePreference(preference) === 'off') return { kind: 'silent', file: '', speaker: who, reason: 'preference-off' };
  const entry = DIALOGUE_CAST[who];
  if (!entry) return { kind: 'silent', file: '', speaker: who, reason: 'uncast' };
  const file = dialogueFile(who, sceneId, variantIndex);
  if (!file) return { kind: 'silent', file: '', speaker: who, reason: 'no-clip' };
  return { kind: 'dialogue', file, speaker: who, actor: entry.actor, reason: 'dialogue-clip' };
}

export const DIALOGUE_REASON = {
  'dialogue-clip': 'kwestia nagrana',
  'no-clip': 'ta kwestia nie ma jeszcze nagrania',
  uncast: 'postać nie ma jeszcze głosu',
  'preference-off': 'narracja wyłączona',
  'no-dialogue': 'scena bez dialogu',
};

export const NARRATION_PREFERENCES = ['ai', 'mission', 'off'];

export const NARRATION_LABEL = {
  ai: 'Lektor AI · scena po scenie',
  mission: 'Nagranie misji',
  off: 'Bez narracji',
};

export const NARRATION_HINT = {
  ai: 'Osobny klip do tekstu każdej sceny; gdy klipu nie ma, gra nagranie misji.',
  mission: 'Jedno nagranie na misję — tak działało przed lektorem AI.',
  off: 'Cisza. Napisy i tekst na ekranie zostają.',
};

export function narrationFile(sceneId) {
  return Object.prototype.hasOwnProperty.call(SCENE_NARRATION, sceneId) ? SCENE_NARRATION[sceneId] : null;
}

export function normalisePreference(value) {
  return NARRATION_PREFERENCES.includes(value) ? value : 'ai';
}

// How much of a season is voiced — used by the settings note and by the tests.
export function narrationCoverage(sceneIds = []) {
  const covered = sceneIds.filter(id => Boolean(narrationFile(id)));
  const missing = sceneIds.filter(id => !narrationFile(id));
  return { covered, missing, total: sceneIds.length, complete: missing.length === 0 };
}

// The single decision the player's preference leads to.
//   { kind: 'scene' | 'mission' | 'silent', file, reason }
export function resolveNarration({ preference = 'ai', sceneId = '', missionAudio = '' } = {}) {
  const mode = normalisePreference(preference);
  if (mode === 'off') return { kind: 'silent', file: '', reason: 'preference-off' };
  if (mode === 'mission') {
    return missionAudio
      ? { kind: 'mission', file: missionAudio, reason: 'preference-mission' }
      : { kind: 'silent', file: '', reason: 'no-mission-audio' };
  }
  const file = narrationFile(sceneId);
  if (file) return { kind: 'scene', file, reason: 'scene-clip' };
  return missionAudio
    ? { kind: 'mission', file: missionAudio, reason: 'fallback' }
    : { kind: 'silent', file: '', reason: 'no-audio' };
}

export function describeSource(source) {
  if (source.kind === 'scene') return 'lektor: ta scena';
  if (source.kind === 'mission') return source.reason === 'fallback' ? 'lektor: nagranie misji (bez klipu sceny)' : 'lektor: nagranie misji';
  return 'lektor wyłączony';
}
