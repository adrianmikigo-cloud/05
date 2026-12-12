import { meetsRelationship } from './relationship-engine.js?v=2';
export const SAVE_KEY = 'warsaw-cinematic-story-v1';
export const SAVE_VERSION = 1;
export function createInitialState() {
  return { version: SAVE_VERSION, missionId: 'prologue', sceneIndex: 0, completedMissions: [], unlockedMissions: ['prologue'], flags: {}, choices: [], inventory: [], clues: [], relationships: { zosia: 0, kuba: 0, antek: 0, nina: 0, mila: 0, halina: 0 }, missionProgress: {}, history: [], preferences: { layout: 'cinema', palette: 'nocturne', textSize: 'm', captions: true, autoPlay: false, autoSpeed: 11000, reducedMotion: false, sfx: true, music: true, cinema: true, narration: 'ai' } };
}
export function snapshotState(state) {
  return structuredClone({ ...state, history: [] });
}
export function objectiveProgress(mission, state) {
  return (mission.objectives || []).map(objective => {
    const done = objective.type === 'complete' ? state.completedMissions.includes(state.missionId)
      : objective.type === 'itemAny' ? objective.items.some(item => state.inventory.includes(item))
        : objective.type === 'flag' ? Object.prototype.hasOwnProperty.call(state.flags, objective.key)
          : objective.type === 'flagValue' ? state.flags[objective.key]===objective.value
            : objective.type === 'relationship' ? meetsRelationship(state,{character:objective.character,min:objective.minimum}) : false;
    return { ...objective, done };
  });
}
