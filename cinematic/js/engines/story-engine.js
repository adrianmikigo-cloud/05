import { applyChoice, canChoose } from './choice-engine.js?v=2';
import { getScene, getMission } from './scene-engine.js?v=6';
import { snapshotState } from './state-engine.js?v=2';
import { saveState } from './save-engine.js?v=2';
import { applyDeduction, canDeduce } from './evidence-engine.js?v=2';

export class StoryEngine {
  constructor(world, state, onChange = () => {}) { this.world = world; this.state = state; this.onChange = onChange; this.silent = false; }
  currentMission() { return getMission(this.world, this.state); }
  currentScene() { return getScene(this.world, this.state); }
  // `silent` is set by director mode: the stage still moves, the save does not.
  persist() { if (this.silent) return false; const ok = saveState(this.state); this.onChange(this.state, ok); return ok; }
  start() { this.state.missionId = this.world.startMission; this.state.sceneIndex = 0; this.persist(); }
  advance() {
    const scene = this.currentScene(); if (!scene || scene.choices?.length) return false;
    const nextId = scene.next; if (!nextId) return false;
    const nextIndex = this.currentMission().scenes.findIndex(item => item.id === nextId); if (nextIndex < 0) return false;
    this.state.history.push(snapshotState(this.state)); this.state.sceneIndex = nextIndex; this.persist(); return true;
  }
  choose(choice) {
    if(!canChoose(choice,this.state,this.world)) return false;
    const missionId = this.state.missionId;
    this.state = applyChoice(this.state, choice, missionId);
    if (choice.nextMission && choice.nextMission !== missionId && !this.state.completedMissions.includes(missionId)) this.state.completedMissions.push(missionId);
    this.persist(); return true;
  }
  deduce(id, selectedFlags=[]) {
    const deduction=this.world.deductions.find(item=>item.id===id);
    if(!canDeduce(deduction,selectedFlags,this.state)) return false;
    const next=applyDeduction(this.state,deduction); if(!next)return false;
    this.state=next; this.persist(); return deduction;
  }
  inspect() {
    const scene = this.currentScene(), clue = scene?.inspect; if (!clue) return null;
    this.state.history.push(snapshotState(this.state));
    this.state.flags[clue.flag] = true;
    if (!this.state.clues.includes(clue.clue)) this.state.clues.push(clue.clue);
    if (clue.item && !this.state.inventory.includes(clue.item)) this.state.inventory.push(clue.item);
    this.persist(); return clue;
  }
  back() {
    if (!this.state.history.length) return false;
    const history = [...this.state.history], prior = history.pop(); this.state = { ...prior, history }; this.persist(); return true;
  }
  jumpToMission(id) {
    if (!this.state.unlockedMissions.includes(id) || !this.world.missions[id]) return false;
    this.state.history.push(snapshotState(this.state)); this.state.missionId = id; this.state.sceneIndex = 0; this.persist(); return true;
  }
  restart() { this.state = { ...this.state, missionId: this.world.startMission, sceneIndex: 0, completedMissions: [], unlockedMissions: [this.world.startMission], flags: {}, choices: [], inventory: [], clues: [], relationships: { zosia:0,kuba:0,antek:0,nina:0,mila:0,halina:0 }, missionProgress: {}, history: [] }; this.persist(); }
  replaceState(state) { this.state = state; this.persist(); }
  updatePreference(key, value) { this.state.preferences[key] = value; this.persist(); }
}
