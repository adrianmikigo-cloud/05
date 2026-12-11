import { SAVE_KEY, SAVE_VERSION, createInitialState } from './state-engine.js?v=2';

export function migrateSave(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.version === SAVE_VERSION && raw.missionId && Array.isArray(raw.unlockedMissions)) return { ...createInitialState(), ...raw, preferences: { ...createInitialState().preferences, ...(raw.preferences || {}) } };
  if (raw.node && typeof raw.node === 'string') {
    const state = createInitialState();
    const oldMission = ({ intro: 'prologue', archive: 'archive', depot: 'depot', puzzle: 'cipher', ending: 'dawn' })[raw.node];
    if (!oldMission) return null;
    state.missionId = oldMission;
    state.inventory = Array.isArray(raw.inventory) ? raw.inventory : [];
    state.clues = Array.isArray(raw.foundShots) ? raw.foundShots : [];
    state.flags.route = oldMission === 'archive' || oldMission === 'depot' ? oldMission : undefined;
    state.unlockedMissions = ['prologue', ...(oldMission !== 'prologue' ? [oldMission] : [])];
    state.completedMissions = Array.isArray(raw.history) ? raw.history.map(entry => ({ intro:'prologue', archive:'archive', depot:'depot', puzzle:'cipher' })[entry.node]).filter(Boolean) : [];
    state.relationships.nina = Number(raw.trust || 0);
    return state;
  }
  return null;
}
export const saveState = state => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; } catch { return false; } };
export const loadState = () => { try { const current=localStorage.getItem(SAVE_KEY); if(current) return migrateSave(JSON.parse(current)); const legacy=localStorage.getItem('wf-book02-story-game-v1'); return legacy ? migrateSave(JSON.parse(legacy)) : null; } catch { return null; } };
export const clearSave = () => { try { localStorage.removeItem(SAVE_KEY); } catch {} };
