import { objectiveProgress } from './state-engine.js?v=2';
import { meetsRelationship } from './relationship-engine.js?v=2';
export function isMissionUnlocked(missionId, world, state) {
  if (state.unlockedMissions.includes(missionId)) return true;
  const mission = world.missions[missionId], gate = mission?.unlockWhen;
  if (!gate) return missionId === world.startMission;
  if (gate.flag) return gate.equals === undefined ? Boolean(state.flags[gate.flag]) : state.flags[gate.flag] === gate.equals;
  if (gate.anyFlag) return gate.anyFlag.some(key => Boolean(state.flags[key]));
  if (gate.completed) return gate.completed.every(id => state.completedMissions.includes(id));
  return false;
}
export function getMissionStatus(missionId, world, state) {
  if (state.completedMissions.includes(missionId)) return 'completed';
  return isMissionUnlocked(missionId, world, state) ? 'available' : 'locked';
}
export function getObjectives(mission, state) { return objectiveProgress(mission, state); }
export function getMissionCompletion(mission, state) {
  const objectives = getObjectives(mission, state);
  return { objectives, requiredDone: objectives.filter(item => !item.optional).every(item => item.done), optionalDone: objectives.filter(item => item.optional && item.done).length, optionalTotal: objectives.filter(item => item.optional).length };
}
