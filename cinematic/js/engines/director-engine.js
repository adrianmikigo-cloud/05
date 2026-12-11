// Director mode — look at any scene of the season without recording it.
//
// The mode is deliberately dumb: it only builds targets and a preview state.
// `app.js` swaps the state in, silences `StoryEngine.persist()`, and puts the
// original state back on exit. Nothing here touches storage or the DOM, so a
// preview can never become a save by accident.

export const PREVIEW_FLAG = 'director_preview';

export function buildSceneIndex(world) {
  const order = world?.missionOrder || Object.keys(world?.missions || {});
  return order.filter(id => world.missions[id]).map(id => {
    const mission = world.missions[id];
    return {
      missionId: id,
      number: mission.number || '',
      title: mission.title || id,
      chapter: mission.chapter || '',
      scenes: (mission.scenes || []).map((scene, index) => ({
        index,
        id: scene.id,
        title: scene.title || scene.id,
        kicker: scene.kicker || '',
        location: scene.location || mission.location || '',
        hasVideo: Boolean(scene.video),
        hasChoices: Boolean(scene.choices?.length),
        hasInspect: Boolean(scene.inspect),
      })),
    };
  });
}

// Accepts `missionId` plus either a scene id or a zero-based index.
export function previewTarget(world, missionId, scene = 0) {
  const mission = world?.missions?.[missionId];
  if (!mission || !mission.scenes?.length) return null;
  const index = typeof scene === 'number' ? scene : mission.scenes.findIndex(item => item.id === scene);
  if (!Number.isInteger(index) || index < 0 || index >= mission.scenes.length) return null;
  return { missionId, sceneIndex: index };
}

export function sceneAt(world, target) {
  if (!target) return null;
  return world?.missions?.[target.missionId]?.scenes?.[target.sceneIndex] || null;
}

// Steps inside one mission: a preview never walks the story graph, because the
// graph would skip scenes that only exist as alternative branches.
export function stepPreview(world, target, delta) {
  const mission = world?.missions?.[target?.missionId];
  if (!mission?.scenes?.length) return null;
  const index = Math.min(Math.max(target.sceneIndex + delta, 0), mission.scenes.length - 1);
  return { missionId: target.missionId, sceneIndex: index };
}

export function describePreview(world, target) {
  const mission = world?.missions?.[target?.missionId];
  const scene = sceneAt(world, target);
  if (!mission || !scene) return null;
  const total = mission.scenes.length;
  const index = target.sceneIndex;
  return {
    mission,
    scene,
    index,
    total,
    label: `${mission.number ? `MISJA ${mission.number} · ` : ''}${mission.title} — ${scene.title}`,
    counter: `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
    atStart: index === 0,
    atEnd: index === total - 1,
  };
}

// The preview state is a copy with the position moved and one marker flag, so
// the stage renders honestly from the player's own flags (a finale previewed on
// a fresh save shows the "unconfirmed cipher" branch, not a fantasy one).
export function previewState(state, target) {
  return {
    ...state,
    missionId: target.missionId,
    sceneIndex: target.sceneIndex,
    flags: { ...state.flags, [PREVIEW_FLAG]: target.missionId },
  };
}

export function isPreviewing(state) {
  return Boolean(state?.flags?.[PREVIEW_FLAG]);
}
