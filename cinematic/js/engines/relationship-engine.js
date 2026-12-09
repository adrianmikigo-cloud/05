const TIERS = [
  { threshold: -2, key: 'strained', label: 'zerwana' },
  { threshold: -1, key: 'wary', label: 'ostrożna' },
  { threshold: 0, key: 'neutral', label: 'neutralna' },
  { threshold: 1, key: 'friendly', label: 'życzliwa' },
  { threshold: 2, key: 'trusted', label: 'zaufanie' },
  { threshold: 4, key: 'close', label: 'bliska więź' },
];
export function relationshipValue(state, character) { return Number(state.relationships?.[character] || 0); }
export function relationshipTier(value) {
  let result=TIERS[0];
  for(const tier of TIERS) if(value>=tier.threshold) result=tier;
  return result;
}
export function meetsRelationship(state, requirement) {
  const value=relationshipValue(state,requirement.character);
  if(requirement.min!==undefined&&value<requirement.min)return false;
  if(requirement.max!==undefined&&value>requirement.max)return false;
  if(requirement.equals!==undefined&&value!==requirement.equals)return false;
  return true;
}
export function matchesRelationshipConditions(conditions,state) {
  return Object.entries(conditions||{}).every(([character,requirement])=>meetsRelationship(state,{character,...requirement}));
}
