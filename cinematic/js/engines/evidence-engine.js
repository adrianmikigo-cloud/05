import { snapshotState } from './state-engine.js?v=2';

export function getFoundEvidence(world, state) {
  return (world.evidence || []).filter(entry => Boolean(state.flags[entry.flag]));
}
export function canDeduce(deduction, selectedFlags, state) {
  if (!deduction || state.flags[deduction.flag]) return false;
  const selected = [...selectedFlags].sort(), required = [...deduction.requires].sort();
  return selected.length === required.length && required.every((flag,index)=>selected[index]===flag) && required.every(flag=>Boolean(state.flags[flag]));
}
export function applyDeduction(state, deduction) {
  if (!deduction || state.flags[deduction.flag]) return null;
  const next=structuredClone(state);
  next.history.push(snapshotState(state));
  next.flags[deduction.flag]=true;
  if(deduction.clue&&!next.clues.includes(deduction.clue))next.clues.push(deduction.clue);
  if(deduction.item&&!next.inventory.includes(deduction.item))next.inventory.push(deduction.item);
  for(const [id,value] of Object.entries(deduction.relationships||{}))next.relationships[id]=(next.relationships[id]||0)+value;
  next.choices.push({missionId:state.missionId,sceneIndex:state.sceneIndex,choiceId:`deduction:${deduction.id}`,at:new Date().toISOString()});
  return next;
}
