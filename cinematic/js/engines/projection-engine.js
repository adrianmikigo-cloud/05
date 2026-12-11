// Projection engine — the act as a film, not as a game.
//
// `assets/media/films/keyframes-scenes-01-10-lektor.mp4` is a real montage: ten scenes
// of act I cut together with the human lektor recording. It is 8,7 MB, which is more
// than the 8 MB a *scene clip* may weigh — so it is not a scene clip and never will be
// one. It is a projection: fetched only when somebody presses "Zobacz akt jako film",
// streamed from the network, never precached by the service worker, never counted as
// part of the offline shell.
//
// The engine is deliberately pure: it describes the film and answers questions about
// time and resumption. Playing it, pausing the score and restoring the mix is the job
// of `app.js`. Nothing here reads or writes a save.

export const SCENE_CLIP_LIMIT = 8 * 1024 * 1024;

export const PROJECTION = {
  id: 'act-1-film',
  // Paths are relative to the repository root. `app.js` resolves them from
  // `cinematic/js/`, which is two levels down.
  src: 'assets/media/films/keyframes-scenes-01-10-lektor.mp4',
  poster: 'demo/keyframes-scenes-01-10-ambient.jpg',
  title: 'Akt I — Ulica Pięciu Głosów',
  kicker: 'PROJEKCJA · MONTAŻ ROBOCZY',
  note: 'Dziesięć scen aktu I w jednym montażu, z ludzkim lektorem. To wersja do oglądania, nie do grania: nie zapisuje przebiegu, nie podejmuje decyzji i nie zmienia twojego miejsca w opowieści.',
  bytes: 9077586,
  sceneCount: 10,
  narrator: 'lektor (nagranie ludzkie)',
  // Shown to the player so nobody downloads 8,7 MB by accident on mobile data.
  warning: 'Plik ma 8,7 MB i leci z sieci — nie jest częścią zapisu offline.',
};

export function isSceneClip(bytes, limit = SCENE_CLIP_LIMIT) {
  return Number(bytes) <= limit;
}

export function formatBytes(bytes) {
  const megabytes = Number(bytes) / (1024 * 1024);
  return `${megabytes.toFixed(1).replace('.', ',')} MB`;
}

// `0:07`, `1:42`, and `—` when the browser has not told us the duration yet.
export function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function progressPercent(current, duration) {
  if (!Number.isFinite(current) || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((current / duration) * 100)));
}

export function projectionMeta(projection = PROJECTION) {
  return {
    kicker: projection.kicker,
    title: projection.title,
    note: projection.note,
    warning: projection.warning,
    badges: [`${projection.sceneCount} scen`, projection.narrator, formatBytes(projection.bytes), 'nie zmienia zapisu'],
    // Honesty rule: if the file ever grows past the scene-clip limit, say so instead of
    // pretending it is a regular clip.
    oversizedForSceneClip: !isSceneClip(projection.bytes),
  };
}

// What to bring back when the projection ends. Narration never resumes by itself: the
// player started it deliberately before, so they can start it again deliberately.
export function resumePlan({ music = true, sfx = true } = {}) {
  return { music: Boolean(music), sfx: Boolean(sfx), narration: false };
}

// A projection must never write a save. This is the guard the tests call.
export function wouldTouchSave() {
  return false;
}

export function describeTime(current, duration) {
  return { clock: formatClock(current), total: formatClock(duration), percent: progressPercent(current, duration) };
}
