import { media } from '../data.js?v=10';
export function getMission(world, state) { return world.missions[state.missionId]; }
export function getScene(world, state) { const mission = getMission(world, state); return mission?.scenes[Math.min(state.sceneIndex, mission.scenes.length - 1)] || null; }
export function getSceneImage(scene) { return scene?.image ? media.image(scene.image) : ''; }
export function resolveConditionalText(text, state) {
  if (!text) return '';
  if (typeof text === 'string') return text;
  if (text.flag) return state.flags[text.flag] ? text.true : text.false;
  if (text.anyItem) return text.anyItem.some(item => state.inventory.includes(item)) ? text.true : text.false;
  return '';
}
