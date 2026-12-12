import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { world, layouts, palettes, validateWorld, media } from '../cinematic/js/data.js';
import { createInitialState } from '../cinematic/js/engines/state-engine.js';
import { StoryEngine } from '../cinematic/js/engines/story-engine.js';
import { getMissionStatus, getObjectives } from '../cinematic/js/engines/mission-engine.js';
import { migrateSave, loadState, saveState, clearSave } from '../cinematic/js/engines/save-engine.js';
import { SAVE_KEY } from '../cinematic/js/engines/state-engine.js';
import { canDeduce, getFoundEvidence } from '../cinematic/js/engines/evidence-engine.js';
import { resolveDialogue } from '../cinematic/js/engines/dialogue-engine.js';
import { canChoose } from '../cinematic/js/engines/choice-engine.js';
import { AudioEngine } from '../cinematic/js/engines/audio-engine.js';
import { getSituation, getStoryboard, getAtlasPlaces, phaseFor, parseLocation, titleCase, tensionFor, PHASES } from '../cinematic/js/engines/situation-engine.js';
import { Reveal, planReveal, tokenize, REVEAL } from '../cinematic/js/engines/reveal-engine.js';
import { SfxEngine, resolveCue } from '../cinematic/js/engines/sfx-engine.js';
import { normalizeCatalog, pickPlate, bridgeOffer, variantOf, plateCaption, MATCH_LABEL, BRIDGE_NOTE } from '../cinematic/js/engines/bridge-engine.js';
import { ScoreEngine, resolveScore, SCORE_MIX, NARRATION_MIX } from '../cinematic/js/engines/score-engine.js';
import { normalizeCity, cityPlace, photoFor, photoCaption, coordinates, cityHref, galleryHref, CITY_SOURCE } from '../cinematic/js/engines/city-engine.js';
import { buildCredits, endingLine, finalChoiceLabel, cipherLine, routeLine, castInOrder, creditsText, ENDING_DEFAULT } from '../cinematic/js/engines/credits-engine.js';
import { endingOptions, requirementText, normalizeCollection, readCollection, recordEnding, foundKeys, collectionSummary, buildEndingCatalog, buildRunGraph, edgeTaken, serializeSave, parseSave } from '../cinematic/js/engines/endings-engine.js';
import { visitedPath, sampleStops, shorten, buildTrailer, TRAILER_MAX_BEATS } from '../cinematic/js/engines/trailer-engine.js';
import { buildCodex, codexTabs, searchCodex, filterCodex, normalizeText, PRECISION_LABEL } from '../cinematic/js/engines/codex-engine.js';
import { buildDossier, dossierText, polishDate } from '../cinematic/js/engines/dossier-engine.js';
import { buildSceneIndex, previewTarget, stepPreview, describePreview, previewState, isPreviewing, PREVIEW_FLAG } from '../cinematic/js/engines/director-engine.js';
import { buildEndingCard, renderEndingCard, parseDeepLink, seedDeepLinkState, missionOrderUpTo, ENDING_SEEDS, CARD_WIDTH, CARD_HEIGHT } from '../cinematic/js/engines/ending-card-engine.js';

test('mission and scene graph is internally valid', () => assert.deepEqual(validateWorld(), []));
test('all referenced scene, portrait, and audio assets exist', () => {
  const checkImage = image => assert.ok(fs.existsSync(path.join('assets/img-webp', image)), `missing image ${image}`);
  const checkAudio = audio => assert.ok(fs.existsSync(path.join('book02/audio', audio)), `missing audio ${audio}`);
  for (const character of Object.values(world.characters)) checkImage(character.image);
  for (const mission of Object.values(world.missions)) {
    if (mission.audio) checkAudio(mission.audio);
    for (const scene of mission.scenes) { checkImage(scene.image); if(scene.video) assert.ok(fs.existsSync(path.join('assets/media/acts',scene.video)), `missing video ${scene.video}`); }
  }
});
test('media helpers never double-prefix absolute URLs', () => {
  const absolute = 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/x.webp';
  assert.equal(media.asset(absolute), absolute, 'asset: pełny URL bez sklejania');
  assert.equal(media.image(absolute), absolute, 'image: pełny URL bez sklejania');
  assert.ok(media.asset('city-reborn/source/x.png').startsWith('https://adrianmikigo-cloud.github.io/04/'), 'asset: ścieżka względna pod MEDIA_ROOT');
  assert.ok(media.image('scenes/scene-01.webp').includes('/assets/img-webp/'), 'image: względna pod assets/img-webp');
});
test('narration playback starts, resumes without rewinding, and can be toggled off', async () => {
  const audio={paused:true,currentTime:0,src:'',playCount:0,play(){this.paused=false;this.playCount++;return Promise.resolve();},pause(){this.paused=true;},removeAttribute(){this.src='';},load(){}};
  const engine=new AudioEngine(audio);
  assert.equal(await engine.play('game-intro.mp3'),true);
  assert.equal(engine.enabled,true);
  audio.currentTime=18;
  await engine.play('game-intro.mp3');
  assert.equal(audio.currentTime,18);
  assert.equal(await engine.toggle('game-intro.mp3'),false);
  assert.equal(audio.paused,true);
  assert.equal(await engine.toggle('game-intro.mp3'),true);
});
test('all thirteen layout presets and eight palettes are available', () => {
  assert.equal(Object.keys(layouts).length, 13);
  assert.equal(Object.keys(palettes).length, 8);
  assert.ok(layouts.cinema && palettes.nocturne);
  for (const key of ['topMenu', 'topLektor', 'topCC', 'topAuto', 'topAll']) {
    assert.ok(layouts[key]?.toggles, `${key} ma własny zestaw przełączników`);
  }
});

test('top-menu presets move the Narration/CC/Auto controls into the HUD', () => {
  const app = fs.readFileSync('cinematic/js/app.js', 'utf8');
  const html = fs.readFileSync('cinematic/index.html', 'utf8');
  const css = fs.readFileSync('cinematic/cinematic.css', 'utf8');
  assert.match(app, /TOP_MENU_LAYOUTS/);
  assert.match(app, /hudMicro/);
  assert.match(html, /id="hudMicro"/);
  assert.match(html, /id="microControls"/);
  assert.match(css, /\.menus-top \.hud-micro/);
});
test('branch choice changes route, relationship, inventory, and unlocks next mission', () => {
  const engine = new StoryEngine(world, createInitialState());
  engine.advance(); engine.advance();
  engine.choose(world.missions.prologue.scenes[2].choices[0]);
  assert.equal(engine.state.flags.route, 'archive');
  assert.equal(engine.state.relationships.halina, 1);
  assert.ok(engine.state.inventory.includes('Mosiężny żeton'));
  assert.equal(getMissionStatus('archive', world, engine.state), 'available');
  assert.equal(getMissionStatus('depot', world, engine.state), 'locked');
  assert.ok(engine.state.completedMissions.includes('prologue'));
});
test('archive evidence and the incorrect cipher still unlock the ending', () => {
  const engine = new StoryEngine(world, createInitialState());
  engine.state.flags.route = 'archive'; engine.state.unlockedMissions.push('archive');
  engine.jumpToMission('archive'); engine.advance();
  engine.choose(world.missions.archive.scenes[1].choices[1]);
  assert.equal(engine.state.flags.archive_evidence, 'map');
  engine.advance();
  engine.choose(world.missions.cipher.scenes[1].choices.find(choice=>choice.id==='code-342'));
  assert.equal(engine.state.flags.cipher_solved, false);
  assert.equal(getMissionStatus('dawn', world, engine.state), 'available');
  assert.equal(getObjectives(world.missions.cipher, engine.state).find(item=>item.id==='cipher-solve').done, true);
});
test('evidence deductions connect only valid discovered pairs and create persistent consequences', () => {
  const engine=new StoryEngine(world,createInitialState());
  engine.state.flags.found_stop=true;engine.state.flags.found_map_line=true;
  assert.equal(getFoundEvidence(world,engine.state).length,2);
  assert.equal(canDeduce(world.deductions[0],['found_map_line','found_stop'],engine.state),true);
  assert.equal(canDeduce(world.deductions[0],['found_stop'],engine.state),false);
  assert.equal(engine.deduce('route-memory',['found_map_line','found_stop']).flag,'deduction_route');
  assert.ok(engine.state.clues.some(clue=>clue.includes('Ślepa 4')));
  assert.equal(engine.state.relationships.zosia,1);
  assert.ok(engine.state.inventory.includes('Połączona mapa Ślepej 4'));
});
test('dialogue reacts to deductions and a solved board unlocks the evidence-based cipher choice', () => {
  const state=createInitialState(),archiveScene=world.missions.archive.scenes[0];
  assert.match(resolveDialogue(archiveScene,state).text,/1988/);
  state.flags.deduction_route=true;
  assert.match(resolveDialogue(archiveScene,state).text,/Połączyliście bilet/);
  const special=world.missions.cipher.scenes[1].choices.find(choice=>choice.id==='code-324-deduced');
  assert.equal(canChoose(special,state,world),false);state.flags.deduction_timing=true;
  assert.equal(canChoose(special,state,world),true);
});
test('side objectives track relationship thresholds and evidence choices', () => {
  const state=createInitialState();state.missionId='archive';state.relationships.halina=1;state.flags.archive_evidence='map';
  const archive=world.missions.archive;
  assert.equal(getObjectives(archive,state).find(item=>item.id==='archive-trust').done,false);
  state.relationships.halina=2;
  assert.equal(getObjectives(archive,state).find(item=>item.id==='archive-trust').done,true);
  assert.equal(getObjectives(archive,state).find(item=>item.id==='archive-copy').done,true);
});
test('relationship side objectives unlock alternate finales that record real outcomes', () => {
  const state=createInitialState();state.missionId='dawn';state.sceneIndex=1;state.flags={route:'archive',archive_evidence:'map',future_date:true};state.relationships.halina=1;
  const engine=new StoryEngine(world,state),choices=world.missions.dawn.scenes[1].choices;
  const archiveChoice=choices.find(choice=>choice.id==='archive-record');
  assert.equal(canChoose(archiveChoice,engine.state,world),false);
  engine.state.relationships.halina=2;
  assert.equal(canChoose(archiveChoice,engine.state,world),true);
  assert.equal(engine.choose(archiveChoice),true);
  assert.equal(engine.state.flags.final_choice,'archive-record');
  assert.ok(engine.state.completedMissions.includes('dawn'));
  assert.ok(engine.state.inventory.includes('Ujawniony rejestr'));

  const depotState=createInitialState();depotState.missionId='dawn';depotState.sceneIndex=1;depotState.flags={route:'depot',token_on_tracks:true};depotState.relationships.kuba=2;
  const depotEngine=new StoryEngine(world,depotState),workshop=choices.find(choice=>choice.id==='workshop-ledger');
  assert.equal(canChoose(workshop,depotEngine.state,world),true);
  depotEngine.choose(workshop);assert.equal(depotEngine.state.flags.final_choice,'workshop-ledger');
  assert.ok(depotEngine.state.inventory.includes('Księga warsztatowa'));
});
test('final dialogue reacts to the relationship earned through optional tasks', () => {
  const scene=world.missions.dawn.scenes[1],state=createInitialState();
  state.flags={route:'archive',archive_evidence:'map',future_date:true};state.relationships.halina=2;
  assert.match(resolveDialogue(scene,state).text,/oryginalny rejestr/);
});
test('save is versioned, reloadable, and migrates the previous game key', () => {
  const memory = new Map();
  globalThis.localStorage = { getItem:key=>memory.get(key)||null, setItem:(key,value)=>memory.set(key,value), removeItem:key=>memory.delete(key) };
  try {
    const state=createInitialState(); state.flags.route='depot'; assert.equal(saveState(state),true); assert.equal(loadState().flags.route,'depot');
    memory.delete(SAVE_KEY); memory.set('wf-book02-story-game-v1',JSON.stringify({node:'archive',inventory:['Stara fotografia']}));
    assert.equal(loadState().missionId,'archive'); assert.ok(loadState().inventory.includes('Stara fotografia'));
    clearSave(); assert.equal(memory.has(SAVE_KEY),false);
  } finally { delete globalThis.localStorage; }
});
test('rewind restores the pre-choice state and save migration recognizes legacy game progress', () => {
  const engine = new StoryEngine(world, createInitialState());
  engine.advance(); engine.advance(); engine.choose(world.missions.prologue.scenes[2].choices[1]);
  assert.equal(engine.state.missionId, 'depot'); assert.equal(engine.back(), true);
  assert.equal(engine.state.missionId, 'prologue'); assert.equal(engine.state.flags.route, undefined);
  const migrated = migrateSave({ node:'archive', inventory:['Stara fotografia'], history:[], trust:2 });
  assert.equal(migrated.missionId, 'archive'); assert.ok(migrated.inventory.includes('Stara fotografia'));
});

test('project identity: FIVE VOICES, stable URL, registered in PROJECTS.md', () => {
  const html = fs.readFileSync('cinematic/index.html', 'utf8');
  assert.match(html, /<title>FIVE VOICES — Ulica Pięciu Głosów/, 'title must lead with the brand');
  assert.match(html, /FIVE VOICES/, 'brand mark missing');
  assert.doesNotMatch(html, /Cinematic Story/, 'old working title left behind');
  assert.match(html, /<h1[^>]*>Ulica<br><em>Pięci(u|u) Głosów<\/em>/, 'work title must stay the h1');

  const registry = fs.readFileSync('PROJECTS.md', 'utf8');
  assert.match(registry, /\|\s*\*\*FIVE VOICES\*\*\s*\|\s*\*Ulica Pięciu Głosów\*\s*\|\s*`cinematic\/`/, 'FIVE VOICES missing from the project registry');
  const folders = [...registry.matchAll(/\|\s*`([a-z0-9_-]+)\/`\s*\|/g)].map(m => m[1]);
  for (const folder of folders) assert.ok(fs.existsSync(folder), `registry points at a missing folder: ${folder}`);
});

// ── Situation strip, atlas and text reveal ─────────────────────────────────

test('every scene reports a coherent situation: place, clock, phase, tension, counts', () => {
  for (const [missionId, mission] of Object.entries(world.missions)) {
    for (let sceneIndex = 0; sceneIndex < mission.scenes.length; sceneIndex += 1) {
      const state = { ...createInitialState(), missionId, sceneIndex };
      const scene = mission.scenes[sceneIndex];
      const situation = getSituation(world, state, mission, scene);
      assert.ok(situation, `${missionId}/${scene.id}: no situation`);
      assert.ok(situation.placeLabel.length > 0, `${scene.id}: empty place`);
      assert.ok([PHASES.night.id, PHASES.predawn.id, PHASES.day.id, PHASES.dusk.id].includes(situation.phase.id));
      assert.ok(situation.tension.level >= 1 && situation.tension.level <= 5, `${scene.id}: tension out of range`);
      assert.equal(situation.tension.label, situation.tension.level >= 1 ? situation.tension.label : '');
      assert.equal(situation.beat, `${String(sceneIndex + 1).padStart(2, '0')} / ${String(mission.scenes.length).padStart(2, '0')}`);
      assert.equal(situation.evidence.total, world.evidence.length);
      assert.ok(situation.objectives.total >= 1);
      assert.equal(situation.objectives.done, 0);
      assert.equal(situation.time, (scene.location || mission.location).match(/\d{2}:\d{2}/)?.[0] || '');
    }
  }
});

test('clock parsing, phase windows and tension steps follow the story', () => {
  assert.deepEqual(parseLocation('ŚRÓDMIEŚCIE · 01:17'), { place: 'ŚRÓDMIEŚCIE', time: '01:17' });
  assert.deepEqual(parseLocation('CZYTELNIA · CHWILĘ PÓŹNIEJ'), { place: 'CZYTELNIA', time: '' });
  assert.equal(titleCase('ŚRÓDMIEŚCIE'), 'Śródmieście');
  assert.equal(phaseFor('01:17').id, 'night');
  assert.equal(phaseFor('03:24').id, 'night');
  assert.equal(phaseFor('04:51').id, 'predawn');
  assert.equal(phaseFor('12:00').id, 'day');
  assert.equal(phaseFor('19:40').id, 'dusk');
  assert.equal(phaseFor('').id, 'night');
  const state = createInitialState();
  const prologue = world.missions.prologue;
  assert.equal(tensionFor(world, state, prologue.scenes[0]).level, 1);
  assert.equal(tensionFor(world, state, prologue.scenes[2]).level, 2, 'a decision raises the tension by one step');
  assert.equal(tensionFor(world, { ...state, missionId: 'dawn' }, world.missions.dawn.scenes[1]).level, 5);
});

test('the storyboard marks the frame on screen, remembered frames and frames ahead', () => {
  const state = { ...createInitialState(), missionId: 'archive', sceneIndex: 1 };
  const frames = getStoryboard(world.missions.archive, state);
  assert.equal(frames.length, world.missions.archive.scenes.length);
  assert.equal(frames.filter(frame => frame.active).length, 1);
  assert.equal(frames[1].active, true);
  assert.deepEqual(frames.map(frame => frame.visited), [true, true]);
  const later = getStoryboard(world.missions.archive, { ...state, sceneIndex: 0 });
  assert.deepEqual(later.map(frame => frame.visited), [true, false]);
});

test('the atlas points at real scenes, opens the current place and locks what comes later', () => {
  const state = createInitialState();
  const places = getAtlasPlaces(world, state);
  assert.equal(places.length, world.atlas.places.length);
  for (const missionId of world.missionOrder) assert.ok(places.some(place => place.missionId === missionId), `no atlas place for ${missionId}`);
  const current = places.find(place => place.active);
  assert.equal(current.missionId, 'prologue');
  assert.equal(current.id, 'srodmiescie');
  assert.equal(places.find(place => place.id === 'tunel').locked, true, 'a place from an unreached act is locked');
  const later = { ...state, missionId: 'archive', sceneIndex: 0, completedMissions: ['prologue'] };
  assert.equal(getAtlasPlaces(world, later).find(place => place.id === 'srodmiescie').visited, true);
});

test('reveal planning keeps every line inside its time budget', () => {
  assert.deepEqual(tokenize('  Dwie   drogi, jedna mapa. '), ['Dwie', 'drogi,', 'jedna', 'mapa.']);
  const short = planReveal(3);
  const long = planReveal(120);
  assert.ok(short.stagger <= REVEAL.maxStagger && short.stagger >= REVEAL.minStagger);
  assert.ok(long.stagger >= REVEAL.minStagger && long.stagger <= REVEAL.maxStagger);
  assert.ok(long.durationMs <= REVEAL.maxMs + 1, `long line takes ${long.durationMs}ms`);
  assert.ok(short.durationMs <= long.durationMs);
  assert.equal(planReveal(0).durationMs, 0);
  assert.equal(planReveal(1).durationMs, REVEAL.tailMs);
});

function fakeClassList() {
  const set = new Set();
  return { add: value => set.add(value), remove: value => set.delete(value), contains: value => set.has(value) };
}
function fakeElement() {
  const doc = {
    createDocumentFragment: () => ({ children: [], append(...nodes) { this.children.push(...nodes); } }),
    createElement: () => ({ className: '', style: { setProperty() {} }, classList: fakeClassList(), textContent: '' }),
    createTextNode: text => ({ textContent: text }),
  };
  const el = {
    ownerDocument: doc, classList: fakeClassList(), style: { props: {}, setProperty(key, value) { this.props[key] = value; } },
    textContent: '', words: [], append(fragment) { this.words = fragment.children.filter(node => node.className === 'word'); },
  };
  return el;
}

test('reveal types the line in words, can be skipped, and finishes exactly once', async () => {
  const el = fakeElement();
  const timers = { queue: [], set(fn, ms) { this.queue.push({ fn, ms }); return this.queue.length; }, clear() {} };
  const reveal = new Reveal({ timers });
  const done = reveal.play(el, 'Miasto pamięta każdą ulicę.');
  assert.equal(reveal.isTyping, true);
  assert.equal(el.classList.contains('is-revealing'), true);
  assert.equal(el.words.length, 4);
  assert.equal(timers.queue[0].ms, planReveal(4).durationMs);

  reveal.finish();
  assert.equal(await done, 4);
  assert.equal(reveal.isTyping, false);
  assert.equal(el.classList.contains('is-complete'), true);
  assert.equal(el.classList.contains('is-revealing'), false);
  reveal.finish();
  assert.equal(await done, 4, 'second skip must not resolve twice');

  const el2 = fakeElement();
  const timers2 = { fn: null, set(fn) { this.fn = fn; return 1; }, clear() {} };
  const reveal2 = new Reveal({ timers: timers2 });
  const done2 = reveal2.play(el2, 'Dwie drogi.');
  timers2.fn();
  assert.equal(await done2, 2, 'the timer alone completes the line');
  assert.equal(reveal2.isTyping, false);
});

test('reduced motion shows the whole line immediately and never animates', async () => {
  const el = fakeElement();
  const reveal = new Reveal({ reducedMotion: () => true });
  const done = await reveal.play(el, 'Ulica Pięciu Głosów');
  assert.equal(done, 3);
  assert.equal(reveal.isTyping, false);
  assert.equal(el.textContent, 'Ulica Pięciu Głosów');
  assert.equal(el.classList.contains('is-revealing'), false);
});

test('the new menus are wired: situation strip, atlas drawer and reveal hooks exist', () => {
  const html = fs.readFileSync('cinematic/index.html', 'utf8');
  const app = fs.readFileSync('cinematic/js/app.js', 'utf8');
  const css = fs.readFileSync('cinematic/cinematic.css', 'utf8');
  const ids = ['situationStrip', 'sitPlace', 'sitPlaceValue', 'sitTime', 'sitTimeValue', 'sitPhase', 'sitPhaseIcon', 'sitPhaseValue', 'sitTension', 'sitTensionBars', 'sitTensionValue', 'sitEvidence', 'sitEvidenceValue', 'sitObjectives', 'sitObjectivesValue', 'openAtlas', 'atlasDrawer', 'atlasPins', 'atlasNow', 'atlasPlaces', 'storyboard', 'atlasFrame', 'atlasFrameImage', 'atlasFrameMeta', 'atlasFrameTitle', 'atlasFrameText'];
  for (const id of ids) {
    assert.match(html, new RegExp(`id="${id}"`), `${id} missing from the markup`);
    assert.match(app, new RegExp(`'${id}'`), `${id} missing from the element registry`);
  }
  assert.match(app, /openAtlas\.onclick/);
  assert.match(app, /revealStory\.play/);
  assert.match(app, /revealStory\.isTyping/);
  for (const rule of ['.situation {', '.sit-chip {', '.atlas-map {', '.atlas-pin {', '.board-frame {', 'word-in']) assert.ok(css.includes(rule), `missing style ${rule}`);
});

// ── Soundscape and the CITY REBORN bridge ──────────────────────────────────

test('every soundscape file exists and every mission has a bed', () => {
  const sound = world.soundscape;
  assert.ok(sound && sound.base && sound.tensionCue && sound.inspectCue);
  for (const file of [sound.base, sound.tensionCue, sound.inspectCue, ...Object.values(sound.byMission)]) {
    assert.ok(fs.existsSync(path.join('assets/audio/sfx', file)), `missing sfx ${file}`);
  }
  for (const missionId of world.missionOrder) assert.ok(sound.byMission[missionId], `no bed for ${missionId}`);
  assert.ok(sound.volume > 0 && sound.volume < 0.5, 'the bed must stay under the narration');
});

test('cues follow the scene: bed per act, bell on a tension step, knock on a fresh clue', () => {
  const mission = world.missions.prologue;
  const state = { ...createInitialState(), missionId: 'prologue', sceneIndex: 0 };
  const situation = (scene, sceneIndex = 0) => getSituation(world, { ...state, sceneIndex }, mission, scene);

  const first = resolveCue(world, state, mission, mission.scenes[0], situation(mission.scenes[0]), null);
  assert.equal(first.ambient, 'city-night.wav');
  assert.equal(first.sting, '', 'the first scene never fires a cue');

  const quiet = resolveCue(world, state, mission, mission.scenes[1], situation(mission.scenes[1], 1), 1);
  assert.equal(quiet.sting, 'knocking.wav', 'a scene with an unexamined clue knocks');

  const choice = resolveCue(world, state, mission, mission.scenes[2], situation(mission.scenes[2], 2), 1);
  assert.equal(choice.sting, 'tram-bell.wav', 'a tension step rings the bell');

  const depot = { ...state, missionId: 'depot' };
  assert.equal(resolveCue(world, depot, world.missions.depot, world.missions.depot.scenes[0], { tension: { level: 3 } }, 3).ambient, 'rain.wav');

  const examined = { ...state, flags: { found_map_line: true } };
  assert.equal(resolveCue(world, examined, mission, mission.scenes[1], situation(mission.scenes[1], 1), 1).sting, '', 'a found clue does not knock again');
});

test('the sfx bus is opt-out, starts an ambient bed, plays a sting and goes quiet on stop', () => {
  const made = [];
  const engine = new SfxEngine({ createAudio: src => { const audio = { src, paused: true, volume: 1, loop: false, plays: 0, play() { this.paused = false; this.plays += 1; return Promise.resolve(); }, pause() { this.paused = true; } }; made.push(audio); return audio; }, volume: 0.2 });

  assert.equal(engine.ambient('rain.wav'), false, 'disabled by default');
  engine.setEnabled(true);
  assert.equal(engine.ambient('rain.wav'), true);
  const rain = made.find(audio => audio.src === 'rain.wav');
  assert.equal(rain.paused, false);
  assert.equal(rain.loop, true);
  assert.equal(rain.volume, 0.2);
  assert.equal(engine.ambient('rain.wav'), true, 'same bed is not restarted');
  assert.equal(rain.plays, 1);

  assert.equal(engine.sting('tram-bell.wav'), true);
  const bell = made.find(audio => audio.src === 'tram-bell.wav');
  assert.equal(bell.loop, false);
  assert.equal(bell.paused, false);

  engine.pause();
  assert.equal(rain.paused, true);
  engine.resume();
  assert.equal(rain.paused, false);

  engine.setEnabled(false);
  assert.equal(rain.paused, true);
  assert.equal(engine.ambient('rain.wav'), false);
});

test('the published CITY REBORN catalog drives the bridge panel', () => {
  const raw = JSON.parse(fs.readFileSync('city-reborn/data/catalog.json', 'utf8'));
  const catalog = normalizeCatalog(raw);
  assert.equal(catalog.plates.length, 1);
  const picked = pickPlate(catalog.plates, { city: world.atlas.city });
  const plate = picked.plate;
  assert.equal(picked.matched, 'city');
  assert.equal(plate.id, 'warsaw-1945-street-01');
  assert.equal(plate.city, 'warsaw');
  assert.equal(plate.cityLabel, 'Warszawa');
  assert.equal(plate.date, '1945');
  assert.equal(plate.variants.length, 3);
  assert.deepEqual(plate.variants.map(item => item.key), ['historical', 'modern', 'future']);
  assert.ok(plate.districtLabel.length > 0);
  assert.ok(fs.existsSync(plate.source), `missing source ${plate.source}`);
  for (const variant of plate.variants) assert.ok(fs.existsSync(variant.file), `missing variant ${variant.file}`);
  assert.equal(variantOf(plate, 'future').key, 'future');
  assert.equal(variantOf(plate, 'nope').key, 'historical', 'unknown variants fall back to the first');
  assert.equal(plateCaption(plate), 'Warszawa · 1945');
  assert.match(BRIDGE_NOTE, /hipotezy/);
});

test('an empty or broken catalog hides the bridge instead of inventing a plate', () => {
  const empty = normalizeCatalog({ plates: [] });
  assert.equal(empty.plates.length, 0);
  assert.equal(pickPlate(empty.plates, { city: 'warsaw' }).plate, null);
  assert.equal(pickPlate(empty.plates, { city: 'warsaw' }).matched, 'none');
  const broken = normalizeCatalog({ plates: [{ id: 'x', source: '', variants: [{ key: 'historical', status: 'ready', file: 'a.png' }] }] });
  assert.equal(broken.plates.length, 0, 'a plate without a source is dropped');
  const pending = normalizeCatalog({ plates: [{ id: 'y', source: 'a.png', variants: [{ key: 'historical', status: 'pending', file: 'b.png' }] }] });
  assert.equal(pending.plates.length, 0, 'a plate without a ready variant is dropped');
  assert.equal(normalizeCatalog(null).plates.length, 0);
});

test('the soundscape switch and the bridge panel are wired into the screen', () => {
  const html = fs.readFileSync('cinematic/index.html', 'utf8');
  const app = fs.readFileSync('cinematic/js/app.js', 'utf8');
  const css = fs.readFileSync('cinematic/cinematic.css', 'utf8');
  for (const id of ['sfxToggle', 'bridgeSection', 'bridgeCopy', 'bridgeStage', 'bridgeBefore', 'bridgeAfter', 'bridgeSlider', 'bridgeModes', 'bridgeNote', 'bridgeLink', 'bridgeHeading']) {
    assert.match(html, new RegExp(`id="${id}"`), `${id} missing from the markup`);
    assert.match(app, new RegExp(`'${id}'`), `${id} missing from the element registry`);
  }
  assert.match(app, /applySoundscape/);
  assert.match(app, /loadBridge\(\)/);
  assert.match(app, /sfx\.pause\(\)/);
  for (const rule of ['.bridge-stage {', '.bridge-mode {', '.bridge-after {', '.bridge-slider {']) assert.ok(css.includes(rule), `missing style ${rule}`);
});

// ── Dynamic score ──────────────────────────────────────────────────────────

function fakeAudio(src) {
  return { src, paused: true, volume: 0, loop: false, preload: '', plays: 0, play() { this.paused = false; this.plays += 1; return Promise.resolve(); }, pause() { this.paused = true; } };
}

test('the score file names are real and both stems exist in the studio audio folder', () => {
  const score = world.score;
  assert.ok(score.calm && score.tense && score.volume > 0);
  const resolveStem = file => file.startsWith('./') ? path.join('cinematic', file) : path.join('story-studio/assets/audio', file);
  for (const file of [score.calm, score.tense]) assert.ok(fs.existsSync(resolveStem(file)), `missing music ${file}`);
  assert.ok(score.volume < (world.soundscape?.volume ?? 0.16) + 0.001, 'the score sits under the ambience');
});

test('the mix follows the tension step and falls silent at the ending card', () => {
  const state = createInitialState();
  const levels = [1, 2, 3, 4, 5].map(level => resolveScore(world, state, { tension: { level } }));
  assert.deepEqual(levels.map(mix => mix.level), [1, 2, 3, 4, 5]);
  assert.deepEqual([levels[0].calm, levels[0].tense], [1, 0]);
  assert.deepEqual([levels[2].calm, levels[2].tense], [0.5, 0.5], 'the middle is a real blend');
  assert.deepEqual([levels[4].calm, levels[4].tense], [0, 1]);
  for (const mix of levels) assert.deepEqual([mix.calm, mix.tense], [SCORE_MIX[mix.level].calm, SCORE_MIX[mix.level].tense]);
  const finished = resolveScore(world, { ...state, flags: { story_complete: true } }, { tension: { level: 5 } });
  assert.equal(finished.finished, true);
  assert.deepEqual([finished.calm, finished.tense], [0, 0], 'the score leaves before the credits');
  assert.equal(resolveScore(world, state, null).level, 1, 'a missing situation falls back to the calm opening');
});

test('the two stems crossfade by steps, duck under narration and stop when disabled', () => {
  const made = [];
  const engine = new ScoreEngine({ createAudio: src => { const audio = fakeAudio(src); made.push(audio); return audio; }, volume: 0.12, stepSize: 0.02 });
  const stem = name => made.find(audio => audio.src === name);

  engine.setEnabled(true);
  engine.play({ calm: 1, tense: 0 });
  const calm = stem('calm');
  assert.equal(calm.paused, false, 'the calm stem starts');
  assert.equal(engine.tracks.size, 1, 'the silent stem is not created');
  for (let step = 0; step < 10; step += 1) engine.tick();
  assert.ok(Math.abs(calm.volume - 0.12) < 0.001, `calm volume ${calm.volume}`);

  engine.play({ calm: 0.5, tense: 0.5 });
  for (let step = 0; step < 20; step += 1) engine.tick();
  const tense = stem('tense');
  assert.equal(tense.paused, false, 'the tension stem joins the blend');
  assert.ok(Math.abs(calm.volume - 0.06) < 0.005 && Math.abs(tense.volume - 0.06) < 0.005, `mix ${calm.volume}/${tense.volume}`);

  assert.equal(engine.duck(true), true);
  for (let step = 0; step < 20; step += 1) engine.tick();
  assert.ok(calm.volume <= 0.12 * NARRATION_MIX + 0.005 && calm.volume > 0.02, `narration mix ${calm.volume}`);
  assert.equal(engine.duck(true), false, 'ducking twice is a no-op');
  engine.duck(false);
  for (let step = 0; step < 20; step += 1) engine.tick();
  assert.ok(calm.volume >= 0.05, 'the mix returns after the narration stops');

  engine.play({ calm: 0, tense: 0 });
  for (let step = 0; step < 30; step += 1) engine.tick();
  assert.equal(calm.volume, 0);
  assert.equal(calm.paused, true, 'silent stems stop instead of burning CPU');

  engine.setEnabled(false);
  assert.equal(tense.paused, true);
  assert.equal(engine.play({ calm: 1, tense: 1 }), undefined);
  assert.equal(engine.tracks.size, 2, 'a disabled engine never creates new audio');
});

// ── The two maps and the archive are connected ────────────────────────────

test('every story place points at a real place in WARSAW MAP, without drift', () => {
  const city = JSON.parse(fs.readFileSync('warsaw-map/data/locations.json', 'utf8'));
  const catalog = JSON.parse(fs.readFileSync('city-reborn/data/catalog.json', 'utf8'));
  const byId = new Map((city.locations || city).map(place => [place.id, place]));
  // The city data marks fiction places with a suffix; the game shows the marker
  // through `precision` instead, so compare the names without it.
  const bareName = name => String(name).replace(/\s*\(fikcja\)$/i, '');
  const names = new Set();
  for (const place of world.atlas.places) {
    assert.ok(place.map?.id, `${place.id}: no city link`);
    const real = byId.get(place.map.id);
    assert.ok(real, `${place.id}: ${place.map.id} does not exist in WARSAW MAP`);
    assert.equal(place.map.label, bareName(real.name_pl), `${place.id}: label drifted from the city data`);
    assert.equal(place.map.precision, real.precision, `${place.id}: precision drifted`);
    assert.ok(catalog.districts[place.districtKey], `${place.id}: unknown district ${place.districtKey}`);
    names.add(place.map.id);
  }
  assert.equal(names.size, world.atlas.places.length, 'each story place uses its own city anchor');
});

test('the bridge prefers a district plate, then the city archive, then anything published', () => {
  const plate = (id, city, district) => ({ id, city, district, source: 'x', variants: [{ key: 'historical' }] });
  const plates = [plate('w-other', 'warsaw', 'wola'), plate('p-praga', 'praga', 'praga'), plate('w-srod', 'warsaw', 'srodmiescie')];
  assert.deepEqual(pickPlate(plates, { city: 'warsaw', district: 'srodmiescie' }), { plate: plates[2], matched: 'district' });
  assert.equal(pickPlate(plates, { city: 'warsaw', district: 'stare-miasto' }).matched, 'city', 'no district plate falls back to the city');
  assert.equal(pickPlate([plate('p-only', 'praga', 'praga')], { city: 'warsaw' }).matched, 'archive');
  assert.equal(pickPlate([], { city: 'warsaw' }).matched, 'none');
  assert.equal(MATCH_LABEL.district, 'płyta dzielnicy');
});

test('WARSAW MAP accepts a deep link to a place from the game atlas', () => {
  const app = fs.readFileSync('warsaw-map/js/app.js', 'utf8');
  assert.match(app, /URLSearchParams\(location\.search\)\.get\("place"\)/, 'the map must read ?place=');
  assert.match(app, /WM\.store\.byId\(deepLink\)/, 'the id must be validated before opening');
  assert.match(app, /openLocation\(deepLink\)/, 'the card must open');
  assert.match(app, /WM\.ui = \{/, 'the UI API must stay exposed');
  const game = fs.readFileSync('cinematic/js/app.js', 'utf8');
  assert.match(game, /\.\.\/warsaw-map\/\?place=/, 'the game must link into the map');
});


// ── The city photographs: the stage borrows from the archive, never copies ──

test('the city archive keeps only published ids and repo-relative image paths', () => {
  const raw = JSON.parse(fs.readFileSync('warsaw-map/data/locations.json', 'utf8'));
  const places = normalizeCity(raw);
  assert.equal(places.length, raw.locations.length, 'every city place survives the join');
  assert.ok(CITY_SOURCE.endsWith('/warsaw-map/data/locations.json'), `unexpected source ${CITY_SOURCE}`);
  assert.ok(fs.existsSync(new URL(CITY_SOURCE)), 'the published database must exist on disk');
  for (const place of places) assert.ok(!place.image.startsWith('../'), `${place.id}: the city path was not resolved`);
  const withPhoto = places.filter(place => place.image);
  assert.ok(withPhoto.length >= 18, `only ${withPhoto.length} places carry a photograph`);
  for (const place of withPhoto) assert.ok(fs.existsSync(place.image), `${place.id}: missing file ${place.image}`);
  assert.ok(!fs.existsSync('cinematic/assets/img-webp/locations'), 'the game must not keep a copy of the archive');
});

test('a story place gets a city photograph only when the archive holds one', () => {
  const places = [
    { id: 'a', name: 'A', district: 'Wola', image: 'assets/x.webp', lat: 52.2, lng: 21 },
    { id: 'b', name: 'B', district: 'Praga', image: '' },
  ];
  assert.equal(photoFor({ map: { id: 'a' } }, places).image, 'assets/x.webp');
  assert.equal(photoFor({ map: { id: 'b' } }, places), null, 'no photograph in the archive → no invented still');
  assert.equal(photoFor({ map: { id: 'zzz' } }, places), null);
  assert.equal(photoFor({}, places), null);
  assert.equal(photoFor({ map: { id: 'a' } }, null), null);
  assert.equal(photoCaption(places[0]), 'A · Wola');
  assert.equal(coordinates(places[0]), '52.20000, 21.00000');
  assert.equal(coordinates(places[1]), '');
  assert.equal(cityPlace(places, 'b').name, 'B');
  assert.equal(cityHref('pokoj-map'), '../warsaw-map/?place=pokoj-map');
  assert.equal(galleryHref('pokoj-map'), '../warsaw-map/gallery.html#loc=pokoj-map');
});

test('every story anchor that has a city photograph points at a real file', () => {
  const city = normalizeCity(JSON.parse(fs.readFileSync('warsaw-map/data/locations.json', 'utf8')));
  let covered = 0;
  for (const place of world.atlas.places) {
    const entry = photoFor(place, city);
    if (!entry) continue;
    covered += 1;
    assert.equal(entry.id, place.map.id, `${place.id}: the photograph belongs to another place`);
    assert.ok(fs.existsSync(entry.image), `${place.id}: missing ${entry.image}`);
  }
  assert.ok(covered >= 5, `only ${covered} of ${world.atlas.places.length} anchors have an archive photograph`);
});

test('the opening scene is anchored in the city archive', () => {
  const city = normalizeCity(JSON.parse(fs.readFileSync('warsaw-map/data/locations.json', 'utf8')));
  const opening = world.missions.prologue.scenes[0];
  const anchor = world.atlas.places.find(place => place.scene === opening.id);
  assert.ok(anchor, 'the opening scene must have an atlas place');
  const entry = photoFor(anchor, city);
  assert.ok(entry, 'the opening scene must have a photograph in the archive');
  assert.ok(fs.existsSync(entry.image), entry.image);
});

test('the archive photograph is credited as the archive, never as the scene', () => {
  const app = fs.readFileSync('cinematic/js/app.js', 'utf8');
  const html = fs.readFileSync('cinematic/index.html', 'utf8');
  for (const id of ['sceneArchive', 'sceneArchiveImage', 'sceneArchiveMeta', 'sceneArchiveCaption', 'sceneArchiveLink', 'atlasCityShot', 'atlasCityShotImage', 'cluePhoto', 'mediaNotice']) {
    assert.match(html, new RegExp(`id="${id}"`), `missing markup ${id}`);
  }
  assert.match(app, /Zdjęcie z archiwum miasta/, 'the caption must name the archive');
  assert.match(app, /kadr dokumentalny, nie scena gry/, 'the caption must admit the frame is documentary');
  assert.match(app, /city-engine\.js/, 'the photograph must come from the shared engine');
  assert.match(app, /item\.sceneId === scene\?\.id/, 'the scene is joined through the atlas place');
  assert.match(app, /galleryHref\(entry\.id\)/, 'the photograph can hand the player to the city gallery');
  // The clue notice keeps its own node: the slider engine may write its errors.
  assert.match(app, /status: el\.mediaNotice/, 'media errors must not overwrite the clue card');
});


// ── Film pack: the credits repeat the run, they do not invent it ───────────

test('a finished run gets credits made only of what really happened', () => {
  const state = {
    ...createInitialState(),
    missionId: 'dawn',
    completedMissions: ['prologue', 'archive', 'cipher'],
    choices: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    clues: ['trop 1', 'trop 2'],
    flags: { route: 'archive', cipher_solved: true, cipher_method: 'deduced', deduction_timing: true, final_choice: 'shared' },
    relationships: { zosia: 2, kuba: 0, antek: 1, nina: 3, mila: 0, halina: 1 },
  };
  const credits = buildCredits(world, state);
  assert.deepEqual(credits.stats, {
    missions: 3, totalMissions: 5, choices: 3, clues: 2,
    // one optional objective is already satisfied by the crafted state
    deductions: 1, totalDeductions: world.deductions.length, optional: 1,
    bonds: ['Zosia', 'Nina'],
  });
  const lines = Object.fromEntries(credits.sections[0].lines);
  assert.equal(lines.MISJE, '3 / 5');
  assert.equal(lines.DECYZJE, '3');
  assert.equal(lines.TROPY, '2');
  assert.equal(lines.DEDUKCJE, `1 / ${world.deductions.length}`);
  assert.equal(lines.TRASA, 'archiwum');
  assert.equal(lines.SZYFR, '3–2–4 — odczytany z rytmu i zegara');
  assert.equal(lines.ZAUFANIE, 'Zosia · Nina');
  assert.equal(credits.ending.line, endingLine('shared'));
  assert.equal(credits.ending.label, 'mapa opublikowana');
  const text = creditsText(credits);
  for (const line of ['FIVE VOICES', 'Ulica Pięciu Głosów', 'TWÓJ PRZEBIEG', 'GŁOSY', 'ŹRÓDŁA', endingLine('shared')]) {
    assert.ok(text.includes(line), `credits miss ${line}`);
  }
});

test('credits never promise an ending the player did not reach', () => {
  const empty = buildCredits(world, createInitialState());
  assert.equal(empty.ending.line, ENDING_DEFAULT);
  assert.equal(empty.ending.label, 'decyzja własna');
  assert.equal(empty.stats.missions, 0);
  assert.equal(empty.stats.choices, 0);
  assert.match(empty.sections[0].lines.find(([label]) => label === 'ZAUFANIE')[1], /żadna relacja/);
  assert.equal(endingLine('archive-record'), ENDING_TEXT_ARCHIVE);
  assert.equal(finalChoiceLabel('nonsense'), 'decyzja własna');
  assert.equal(cipherLine({}), 'własna droga — rytm nie został powtórzony');
  assert.equal(cipherLine({ cipher_solved: true }), '3–2–4 — powtórzony z kasety Niny');
  assert.equal(routeLine({ route: 'depot' }), 'zajezdnia');
  assert.equal(routeLine({}), 'droga wspólna');
});

test('the cast is listed in the order the story gives it a voice', () => {
  const names = castInOrder(world);
  assert.deepEqual(names, ['Zosia', 'Antek', 'Nina', 'Halina', 'Kuba', 'Mila']);
  const credits = buildCredits(world, createInitialState());
  const voices = credits.sections.find(section => section.key === 'cast');
  assert.deepEqual(voices.lines.map(([name]) => name), names);
});

test('the film pack uses only clips light enough to ride on a scene', () => {
  const oversized = [];
  const check = clip => {
    const file = path.join('assets/media/acts', clip);
    assert.ok(fs.existsSync(file), `missing clip ${clip}`);
    const mb = fs.statSync(file).size / (1024 * 1024);
    if (mb > 8) oversized.push(`${clip} (${mb.toFixed(1)} MB)`);
  };
  for (const mission of Object.values(world.missions)) for (const scene of mission.scenes) if (scene.video) check(scene.video);
  assert.ok(world.film?.creditsVideo, 'the credits need their own clip');
  check(world.film.creditsVideo);
  assert.deepEqual(oversized, [], 'no scene may preload a master heavier than 8 MB');
  const clips = Object.values(world.missions).flatMap(mission => mission.scenes.map(scene => scene.video).filter(Boolean));
  assert.equal(new Set(clips).size, clips.length, 'two scenes must not share one clip by accident');
  assert.ok(clips.length >= 3, `only ${clips.length} scenes carry a clip`);
});

const ENDING_TEXT_ARCHIVE = 'Halina zaufała wam na tyle, by wspólnie ujawnić oryginalny rejestr. Ulica nie może już zniknąć z oficjalnej mapy.';


// ── The endings archive: catalogue from data, graph from the run ───────────

const memoryStorage = () => {
  const map = new Map();
  return { getItem: key => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key) };
};

test('the endings catalogue is read from the finale itself', () => {
  const options = endingOptions(world);
  assert.deepEqual(options.map(option => option.key), ['shared', 'hidden', 'archive-record', 'workshop-ledger']);
  for (const option of options) {
    assert.ok(option.label.length > 10, `${option.key}: no label`);
    assert.equal(option.line, endingLine(option.key));
  }
  const archive = options.find(option => option.key === 'archive-record');
  assert.deepEqual(archive.hints, ['droga: archiwum', 'dowód z archiwum: mapa', 'data z przyszłości', 'zaufanie Halina ≥ 2']);
  assert.deepEqual(options.find(option => option.key === 'shared').hints, []);
  assert.deepEqual(requirementText([{ relationship: 'kuba', min: 2 }]), ['zaufanie Kuba ≥ 2']);
});

test('the archive records one visit per hour, not one per reload', () => {
  const storage = memoryStorage();
  const state = { flags: { final_choice: 'shared', route: 'archive' } };
  recordEnding(state, 1_000_000, storage);
  recordEnding(state, 1_000_000 + 60_000, storage);
  assert.equal(readCollection(storage).items.length, 1, 'a reload within the hour is the same visit');
  recordEnding({ flags: { final_choice: 'hidden' } }, 1_000_000 + 120_000, storage);
  assert.equal(readCollection(storage).items.length, 2);
  assert.deepEqual(foundKeys(readCollection(storage)), ['shared', 'hidden']);
  recordEnding(state, 1_000_000 + 7_200_000, storage);
  assert.equal(readCollection(storage).items.length, 3, 'a later replay counts');
  assert.deepEqual(collectionSummary(world, readCollection(storage)), { found: 2, total: 4, complete: false });
});

test('the archive survives junk in storage', () => {
  assert.deepEqual(normalizeCollection(null).items, []);
  assert.deepEqual(normalizeCollection({ items: [null, {}, { key: 42 }, { key: 'shared' }] }).items, [{ key: 'shared' }]);
  const broken = { getItem: () => '{not json', setItem: () => {} };
  assert.deepEqual(readCollection(broken).items, []);
  const throwing = { getItem: () => { throw new Error('denied'); } };
  assert.deepEqual(readCollection(throwing).items, []);
});

test('the catalogue marks what was found and hides the rest', () => {
  const storage = memoryStorage();
  recordEnding({ flags: { final_choice: 'shared' } }, 5, storage);
  const catalog = buildEndingCatalog(world, readCollection(storage));
  assert.deepEqual(catalog.map(option => option.found), [true, false, false, false]);
  assert.ok(catalog[0].at > 0);
  assert.equal(catalog[1].at, 0);
});

test('the run graph follows the route the player actually took', () => {
  const fresh = buildRunGraph(world, createInitialState());
  assert.equal(fresh.nodes.length, 5);
  assert.equal(fresh.nodes.find(node => node.id === 'prologue').current, true);
  assert.deepEqual(fresh.edges.filter(edge => edge.taken), [], 'a fresh run has no road behind it');

  const archiveRun = buildRunGraph(world, {
    ...createInitialState(), missionId: 'cipher', completedMissions: ['prologue', 'archive'],
    flags: { route: 'archive' },
  });
  const taken = archiveRun.edges.filter(edge => edge.taken).map(edge => `${edge.from}->${edge.to}`);
  assert.deepEqual(taken, ['prologue->archive', 'archive->cipher']);
  assert.equal(archiveRun.nodes.find(node => node.id === 'archive').done, true);

  const finished = buildRunGraph(world, {
    ...createInitialState(), missionId: 'dawn', completedMissions: ['prologue', 'depot', 'cipher'],
    flags: { route: 'depot', story_complete: true },
  });
  assert.ok(finished.edges.find(edge => edge.from === 'cipher' && edge.to === 'dawn').taken);
  assert.equal(edgeTaken('prologue', 'archive', { flags: { route: 'depot' } }), false);
});

test('a save travels out and back without losing the run', () => {
  const state = {
    ...createInitialState(), missionId: 'archive', sceneIndex: 1,
    completedMissions: ['prologue'], unlockedMissions: ['prologue', 'archive'],
    flags: { route: 'archive' }, clues: ['Skasowany bilet'], relationships: { ...createInitialState().relationships, halina: 1 },
  };
  const text = serializeSave(state);
  const payload = JSON.parse(text);
  assert.equal(payload.kind, 'five-voices-save');
  assert.ok(payload.exportedAt);
  const restored = parseSave(text);
  assert.equal(restored.missionId, 'archive');
  assert.equal(restored.sceneIndex, 1);
  assert.deepEqual(restored.clues, ['Skasowany bilet']);
  assert.equal(restored.preferences.cinema, true, 'old or partial saves get current defaults');
  assert.equal(parseSave('not json'), null);
  assert.equal(parseSave('{"state":{"unknown":true}}'), null);
  const legacy = parseSave(JSON.stringify({ node: 'archive', inventory: ['żeton'], foundShots: ['trop'], trust: 2 }));
  assert.equal(legacy.missionId, 'archive');
  assert.equal(legacy.relationships.nina, 2, 'the old save format still migrates');
});


// ── The trailer: the run remembers itself, nothing is staged ───────────────

test('the trailer walks only the scenes the run actually stood in', () => {
  const state = {
    ...createInitialState(),
    missionId: 'archive', sceneIndex: 0,
    history: [
      { missionId: 'prologue', sceneIndex: 0 },
      { missionId: 'prologue', sceneIndex: 1 },
      { missionId: 'prologue', sceneIndex: 1 }, // inspecting a clue does not move
      { missionId: 'prologue', sceneIndex: 2 },
    ],
  };
  assert.deepEqual(visitedPath(state).map(stop => `${stop.missionId}:${stop.sceneIndex}`), [
    'prologue:0', 'prologue:1', 'prologue:2', 'archive:0',
  ]);
  assert.deepEqual(visitedPath(createInitialState()), [{ missionId: 'prologue', sceneIndex: 0 }]);
});

test('a long run is sampled evenly, keeping the first and the last scene', () => {
  const stops = Array.from({ length: 20 }, (_, index) => ({ missionId: 'prologue', sceneIndex: index }));
  const picked = sampleStops(stops, 8);
  assert.equal(picked.length, 8);
  assert.equal(picked[0].sceneIndex, 0);
  assert.equal(picked[7].sceneIndex, 19);
  for (let index = 1; index < picked.length; index += 1) {
    assert.ok(picked[index].sceneIndex > picked[index - 1].sceneIndex, 'the order of the run survives sampling');
  }
  assert.equal(sampleStops(stops, 40).length, 20, 'a short run is not padded');
  assert.equal(TRAILER_MAX_BEATS, 8);
});

test('every trailer beat is a real scene with a real image', () => {
  const state = {
    ...createInitialState(),
    missionId: 'dawn', sceneIndex: 1,
    completedMissions: ['prologue', 'archive', 'cipher'],
    history: [
      { missionId: 'prologue', sceneIndex: 0 },
      { missionId: 'prologue', sceneIndex: 2 },
      { missionId: 'archive', sceneIndex: 0 },
      { missionId: 'cipher', sceneIndex: 0 },
      { missionId: 'dawn', sceneIndex: 0 },
    ],
    flags: { route: 'archive', cipher_solved: true, final_choice: 'shared' },
  };
  const trailer = buildTrailer(world, state);
  assert.equal(trailer.beats.length, 6);
  for (const beat of trailer.beats) {
    assert.ok(beat.image, `${beat.sceneId}: no image`);
    assert.ok(fs.existsSync(path.join('assets/img-webp', beat.image)), `${beat.sceneId}: missing ${beat.image}`);
    assert.ok(beat.title.length > 0);
    assert.ok(beat.text.length <= 151, `${beat.sceneId}: text not shortened`);
    assert.match(beat.meta, /MISJA/);
  }
  assert.equal(trailer.ending.line, endingLine('shared'));
  assert.match(trailer.ending.summary, /misji/);
  assert.equal(trailer.ending.stats.choices, 0);
});

test('shortening a line never cuts a sentence in half without saying so', () => {
  assert.equal(shorten('Krótko.', 50), 'Krótko.');
  const long = shorten('Pierwsze zdanie jest długie i spokojne. Drugie zdanie jest tylko po to, żeby przekroczyć limit znaków w teście.', 60);
  assert.ok(long.endsWith('…'));
  assert.ok(long.length <= 61);
  assert.ok(!long.includes('Drugie'));
  assert.equal(shorten('  spacje   i   nowe\nlinie  ', 40), 'spacje i nowe linie');
});


// ── Kodeks: the case file, built from this save and the city database ──────

const cityPlaces = normalizeCity(JSON.parse(fs.readFileSync('warsaw-map/data/locations.json', 'utf8')));

test('the codex counts what this save actually saw', () => {
  const state = {
    ...createInitialState(), missionId: 'archive', completedMissions: ['prologue'],
    unlockedMissions: ['prologue', 'archive'], flags: { route: 'archive', found_stop: true },
    relationships: { ...createInitialState().relationships, zosia: 2 },
  };
  const codex = buildCodex(world, state, cityPlaces);
  assert.equal(codex.people.length, 6);
  const zosia = codex.people.find(person => person.id === 'zosia');
  assert.equal(zosia.met, true);
  assert.equal(zosia.trust, 2);
  assert.equal(zosia.chapterCount, zosia.chapters.length);
  assert.ok(zosia.chapters.length >= 1);
  const mila = codex.people.find(person => person.id === 'mila');
  assert.equal(mila.met, false);
  assert.equal(mila.trust, 0);
  assert.equal(codex.counts.people.total, 6);
  assert.equal(codex.counts.people.found, codex.people.filter(person => person.met).length);
  assert.deepEqual(codexTabs(codex).map(tab => tab.key), ['people', 'places', 'clues', 'deductions']);
  assert.equal(codexTabs(codex)[2].count.total, 8);
});

test('codex places join the city database without inventing a photograph', () => {
  const codex = buildCodex(world, createInitialState(), cityPlaces);
  assert.equal(codex.places.length, 6);
  const centrum = codex.places.find(place => place.anchor?.id === 'metro-centrum');
  assert.ok(centrum.photo.startsWith('assets/img-webp/locations/'));
  assert.equal(centrum.district, 'Śródmieście');
  assert.equal(PRECISION_LABEL[centrum.anchor.precision], 'rejon');
  const most = codex.places.find(place => place.anchor?.id === 'most-slasko-dabrowski');
  assert.equal(most.photo, '', 'no photograph in the archive means no photograph in the codex');
  assert.ok(most.anchor.label.includes('Most'), 'the anchor is still described');
  assert.equal(PRECISION_LABEL[most.anchor.precision], 'dokładne');
});

test('codex clues and deductions reveal only what the run found', () => {
  const state = { ...createInitialState(), flags: { found_stop: true, found_map_line: true, deduction_route: true } };
  const codex = buildCodex(world, state, cityPlaces);
  assert.equal(codex.clues.filter(clue => clue.found).length, 2);
  assert.equal(codex.clues.find(clue => clue.id === 'clock_found').found, false);
  const deduction = codex.deductions.find(item => item.id === 'route-memory');
  assert.equal(deduction.solved, true);
  assert.deepEqual(deduction.requires.map(item => [item.title, item.found]), [
    ['Bilet na przystanku', true], ['Nazwa wymazanej ulicy', true],
  ]);
  const locked = codex.deductions.find(item => item.id === 'tomorrow-proof');
  assert.equal(locked.solved, false);
  assert.equal(locked.requires.every(item => item.found === false), true);
});

test('codex search ignores diacritics and stays inside the open tab', () => {
  assert.equal(normalizeText('Ślepa Ulica'), 'slepa ulica');
  assert.equal(normalizeText('Żeton na torach'), 'zeton na torach');
  assert.equal(filterCodex([{ name: 'Zajezdnia tramwajowa' }, { name: 'Most' }], 'ZAJEZ').length, 1);
  assert.equal(filterCodex([{ title: 'Bilet na przystanku' }], 'bilet').length, 1);
  assert.equal(filterCodex([{ title: 'Bilet' }], '').length, 1, 'an empty query keeps everything');
  const codex = buildCodex(world, createInitialState(), cityPlaces);
  assert.equal(searchCodex(codex, 'places', 'zajezdnia').length, 1);
  assert.equal(searchCodex(codex, 'people', 'zajezdnia').length, 0, 'the tab decides the fields');
  assert.equal(searchCodex(codex, 'clues', '').length, 8);
});

// ── Shareable ending card and deep links ────────────────────────────────────
const finishedState = () => ({
  ...createInitialState(),
  missionId: 'dawn',
  sceneIndex: 1,
  completedMissions: ['prologue', 'archive', 'depot', 'cipher'],
  clues: ['Bilet na przystanku', 'Stara fotografia'],
  choices: [{ id: 'copy-map' }, { id: 'archive-record' }],
  flags: { route: 'archive', archive_evidence: 'map', future_date: true, cipher_solved: true, cipher_method: 'deduced', final_choice: 'archive-record', story_complete: true, deduction_route: true },
  relationships: { ...createInitialState().relationships, halina: 3 },
});

test('ending card is built only from what the run actually did', () => {
  const card = buildEndingCard(world, finishedState(), { baseUrl: 'https://example.test/cinematic/', now: '2026-12-09T10:00:00Z' });
  assert.equal(card.filename, 'five-voices-archive-record-ending-card.png');
  assert.equal(card.ending.label, 'rejestr Haliny ujawniony');
  assert.equal(card.stats.missions, 4);
  assert.equal(card.stats.totalMissions, 5, 'the card repeats the credits denominator, never its own');
  assert.equal(card.stats.choices, 2);
  assert.equal(card.stats.deductions, 1);
  assert.equal(card.route, 'archiwum');
  assert.match(card.cipher, /3–2–4/);
  assert.equal(card.bonds, 'Halina');
  assert.deepEqual(card.stats.bonds, ['Halina']);
  const url = new URL(card.shareUrl);
  assert.equal(url.origin + url.pathname, 'https://example.test/cinematic/');
  assert.equal(url.searchParams.get('mission'), 'dawn');
  assert.equal(url.searchParams.get('ending'), 'archive-record');
  assert.ok(card.dateLabel.includes('2026'), 'the card is dated');
  assert.match(card.shareText, /rejestr Haliny ujawniony/);
  assert.equal(CARD_WIDTH, 1080);
  assert.equal(CARD_HEIGHT, 1350);
});

test('an empty run never claims an ending it did not reach', () => {
  const card = buildEndingCard(world, createInitialState(), { baseUrl: '' });
  assert.equal(card.stats.missions, 0);
  assert.equal(card.stats.choices, 0);
  assert.equal(card.ending.label, 'decyzja własna');
  assert.equal(card.shareUrl.startsWith('?'), true, 'no base URL still yields a relative link');
});

test('deep links are accepted only for real missions and scenes', () => {
  assert.equal(parseDeepLink('', world), null);
  assert.equal(parseDeepLink('?mission=atlantis', world), null);
  assert.equal(parseDeepLink('?mission=dawn&scene=nope', world), null);
  const link = parseDeepLink('?mission=dawn&scene=dawn-choice&ending=shared', world);
  assert.deepEqual(link, { missionId: 'dawn', sceneId: 'dawn-choice', ending: 'shared', view: 'play' });
  assert.equal(parseDeepLink('?mission=dawn&scene=dawn-1&view=preview', world).view, 'preview');
  assert.equal(parseDeepLink('?mission=dawn&view=director', world), null, 'only known views are accepted');
  assert.equal(parseDeepLink('?mission=dawn&view=play', world).view, 'play');
  const bare = parseDeepLink('?mission=cipher', world);
  assert.equal(bare.missionId, 'cipher');
  assert.equal(bare.sceneId, world.missions.cipher.scenes[0].id, 'a mission without a scene starts at its first scene');
  assert.deepEqual(missionOrderUpTo(world, 'cipher'), ['prologue', 'archive', 'depot', 'cipher']);
  assert.deepEqual(missionOrderUpTo(world, 'nope'), []);
});

test('a borrowed route unlocks its past and keeps the finale playable', () => {
  const finale = world.missions.dawn.scenes.find(scene => scene.choices?.some(choice => choice.end));
  for (const ending of Object.keys(ENDING_SEEDS)) {
    const link = { missionId: 'dawn', sceneId: finale.id, ending };
    const seeded = seedDeepLinkState(createInitialState(), link, world);
    assert.equal(seeded.missionId, 'dawn');
    assert.equal(seeded.sceneIndex, world.missions.dawn.scenes.findIndex(scene => scene.id === finale.id));
    assert.deepEqual(seeded.unlockedMissions, ['prologue', 'archive', 'depot', 'cipher', 'dawn']);
    assert.equal(seeded.flags.run_preview, ending);
    const choice = finale.choices.find(item => item.set?.final_choice === ending);
    assert.ok(choice, `${ending} maps to a finale choice`);
    const branch = { archive: 'archive', depot: 'depot' }[ENDING_SEEDS[ending].flags.route];
    if (branch) {
      assert.equal(seeded.completedMissions.includes(branch), true, `${ending} keeps its own branch in the past`);
      assert.equal(seeded.completedMissions.includes(branch === 'archive' ? 'depot' : 'archive'), false, `${ending} never claims the branch it skipped`);
    }
    assert.equal(canChoose(choice, seeded, world), true, `${ending} must stay reachable from its own link`);
  }
  const plain = seedDeepLinkState(createInitialState(), { missionId: 'cipher', sceneId: null, ending: null }, world);
  assert.deepEqual(plain.completedMissions, [], 'a plain jump does not fake completed missions');
  assert.equal(plain.flags.run_preview, 'cipher');
});

test('the ending card draws every line it promises onto the canvas', () => {
  const drawn = [];
  const gradient = { addColorStop() {} };
  const ctx = {
    fillStyle: '', strokeStyle: '', font: '', textAlign: '', lineWidth: 0,
    fillRect() {}, strokeRect() {}, createRadialGradient() { return gradient; },
    measureText: value => ({ width: String(value).length * 18 }),
    fillText: (value, x, y) => drawn.push([String(value), x, y]),
  };
  const card = buildEndingCard(world, finishedState(), { baseUrl: 'https://example.test/cinematic/' });
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  assert.equal(renderEndingCard(canvas, card), canvas);
  assert.equal(canvas.width, CARD_WIDTH);
  assert.equal(canvas.height, CARD_HEIGHT);
  const text = drawn.map(([value]) => value);
  assert.ok(text.includes('Ulica Pięciu Głosów'), 'the work title is on the card');
  assert.ok(text.includes('rejestr Haliny ujawniony'), 'so is the ending');
  assert.ok(text.some(value => value.includes('MISJE')), 'the stats keep their labels');
  assert.ok(text.some(value => value.includes('example.test')), 'the card carries its own link');
  assert.equal(text.some(value => /undefined|NaN|null/.test(value)), false, `no empty field leaks into the card: ${text.filter(v => /undefined|NaN|null/.test(v)).join(' | ')}`);
  const rows = drawn.filter(([, x]) => x === 72).map(([, , y]) => y);
  assert.ok(Math.max(...rows) < CARD_HEIGHT, 'nothing is drawn below the card');
  assert.equal(renderEndingCard({ getContext: () => null }, card), null, 'a canvas-less browser is handled');
});

// ── Director mode: show any scene, record nothing ───────────────────────────
test('the scene index covers every scene of the season exactly once', () => {
  const index = buildSceneIndex(world);
  assert.deepEqual(index.map(group => group.missionId), world.missionOrder);
  const total = Object.values(world.missions).reduce((sum, mission) => sum + mission.scenes.length, 0);
  assert.equal(index.reduce((sum, group) => sum + group.scenes.length, 0), total);
  const prologue = index[0];
  assert.equal(prologue.scenes[0].id, world.missions.prologue.scenes[0].id);
  assert.equal(prologue.scenes[0].kicker.includes('PROLOG'), true);
  assert.equal(prologue.scenes.every(scene => scene.title && typeof scene.index === 'number'), true);
  assert.equal(buildSceneIndex({}).length, 0, 'an empty world has nothing to direct');
});

test('preview targets accept ids and indexes, and refuse anything else', () => {
  const mission = world.missions.cipher;
  const byId = previewTarget(world, 'cipher', mission.scenes[1].id);
  assert.deepEqual(byId, { missionId: 'cipher', sceneIndex: 1 });
  assert.deepEqual(previewTarget(world, 'cipher', 0), { missionId: 'cipher', sceneIndex: 0 });
  assert.equal(previewTarget(world, 'atlantis', 0), null);
  assert.equal(previewTarget(world, 'cipher', 'nope'), null);
  assert.equal(previewTarget(world, 'cipher', 99), null);
  assert.equal(previewTarget(world, 'cipher', -1), null);
  assert.equal(previewTarget(world, 'cipher', 1.5), null);
});

test('stepping stays inside one mission instead of walking the story graph', () => {
  const total = world.missions.cipher.scenes.length;
  let target = { missionId: 'cipher', sceneIndex: 0 };
  assert.equal(stepPreview(world, target, -1).sceneIndex, 0, 'the first scene is the floor');
  for (let step = 1; step < total; step += 1) target = stepPreview(world, target, 1);
  assert.equal(target.sceneIndex, total - 1);
  assert.equal(stepPreview(world, target, 1).sceneIndex, total - 1, 'the last scene is the ceiling');
  assert.equal(stepPreview(world, { missionId: 'atlantis', sceneIndex: 0 }, 1), null);
});

test('the preview bar describes the scene it is showing', () => {
  const info = describePreview(world, { missionId: 'prologue', sceneIndex: 0 });
  assert.equal(info.mission.title, world.missions.prologue.title);
  assert.equal(info.counter, `01 / ${String(world.missions.prologue.scenes.length).padStart(2, '0')}`);
  assert.match(info.label, new RegExp(`MISJA ${world.missions.prologue.number}`));
  assert.equal(info.atStart, true);
  assert.equal(info.atEnd, world.missions.prologue.scenes.length === 1);
  assert.equal(describePreview(world, { missionId: 'atlantis', sceneIndex: 0 }), null);
});

test('a preview state is a copy with a marker, never a rewrite of the save', () => {
  const state = { ...createInitialState(), flags: { route: 'archive' }, missionId: 'cipher', sceneIndex: 0 };
  const preview = previewState(state, { missionId: 'dawn', sceneIndex: 1 });
  assert.equal(preview.missionId, 'dawn');
  assert.equal(preview.sceneIndex, 1);
  assert.equal(preview.flags[PREVIEW_FLAG], 'dawn');
  assert.equal(preview.flags.route, 'archive', 'the player flags still drive the text');
  assert.equal(state.missionId, 'cipher', 'the original state is untouched');
  assert.equal(state.flags[PREVIEW_FLAG], undefined);
  assert.equal(isPreviewing(preview), true);
  assert.equal(isPreviewing(state), false);
  assert.equal(isPreviewing(undefined), false);
});

test('a silent StoryEngine advances the stage without writing the save', () => {
  const memory = new Map();
  globalThis.localStorage = { getItem:key=>memory.get(key)||null, setItem:(key,value)=>memory.set(key,value), removeItem:key=>memory.delete(key) };
  try {
    const engine = new StoryEngine(world, createInitialState());
    engine.start();
    const saved = memory.get(SAVE_KEY);
    engine.silent = true;
    assert.equal(engine.advance(), true, 'the scene still changes');
    assert.equal(memory.get(SAVE_KEY), saved, 'the save is left exactly as it was');
    engine.silent = false;
    engine.advance();
    assert.notEqual(memory.get(SAVE_KEY), saved, 'a real run writes again');
  } finally { delete globalThis.localStorage; }
});

// ── Case dossier: the run as a printable document ──────────────────────────
test('a fresh run produces an honest, nearly empty dossier', () => {
  const dossier = buildDossier(world, createInitialState(), { now: '2026-12-09T09:00:00Z' });
  assert.equal(dossier.statusLabel, 'przebieg w trakcie');
  assert.equal(dossier.ending.reached, false);
  assert.equal(dossier.ending.label, 'decyzja własna');
  assert.deepEqual(dossier.decisions, []);
  assert.deepEqual(dossier.evidence, []);
  assert.deepEqual(dossier.deductions, []);
  assert.equal(dossier.dateLabel, '9 grudnia 2026');
  assert.deepEqual(dossier.route.map(mission => mission.status), ['available', 'locked', 'locked', 'locked', 'locked']);
  assert.equal(dossier.route[1].statusLabel, 'zablokowana');
  assert.equal(dossier.voices.length, Object.keys(world.characters).length);
  assert.ok(dossier.sources.length >= 4);
  assert.equal(dossier.run.find(([label]) => label === 'DECYZJE')[1], '0');
});

test('a finished dossier repeats the credits, not a nicer version of them', () => {
  const state = {
    ...createInitialState(),
    missionId: 'dawn',
    sceneIndex: 1,
    completedMissions: ['prologue', 'archive', 'cipher'],
    clues: ['Skasowany bilet'],
    flags: { route: 'archive', archive_evidence: 'map', found_stop: true, found_map_line: true, cipher_solved: true, cipher_method: 'deduced', deduction_route: true, final_choice: 'archive-record', story_complete: true },
    choices: [
      { missionId: 'archive', sceneIndex: 1, choiceId: 'copy-map' },
      { missionId: 'dawn', sceneIndex: 1, choiceId: 'archive-record' },
    ],
    inventory: ['Kopia planu'],
    relationships: { ...createInitialState().relationships, halina: 3 },
  };
  const dossier = buildDossier(world, state, { now: new Date('2026-12-09T12:00:00Z') });
  const credits = buildCredits(world, state);
  assert.equal(dossier.statusLabel, 'przebieg ukończony');
  assert.equal(dossier.ending.reached, true);
  assert.equal(dossier.ending.label, credits.ending.label);
  assert.equal(dossier.ending.line, credits.ending.line);
  assert.deepEqual(dossier.run.map(([label]) => label), ['MISJE', 'DECYZJE', 'TROPY', 'DEDUKCJE', 'CELE POBOCZNE', 'TRASA', 'SZYFR']);
  assert.equal(dossier.run.find(([label]) => label === 'MISJE')[1], `${credits.stats.missions} / ${credits.stats.totalMissions}`);
  assert.equal(dossier.run.find(([label]) => label === 'TRASA')[1], 'archiwum');
  assert.deepEqual(dossier.decisions.map(decision => decision.label), [
    'Przepisać plan i zostawić zdjęcie.',
    'Ujawnić archiwalny oryginał razem z Haliną.',
  ]);
  assert.equal(dossier.decisions[0].mission, 'MISJA 02A · Archiwum, które nie śpi');
  assert.equal(dossier.decisions[0].scene, 'Fotografia sprzed siedemdziesięciu lat');
  assert.deepEqual(dossier.evidence.map(clue => clue.title), ['Bilet na przystanku', 'Nazwa wymazanej ulicy']);
  assert.deepEqual(dossier.deductions.map(item => item.title), ['Przystanek wskazuje ulicę']);
  assert.equal(dossier.voices.find(voice => voice.id === 'halina').tier, 'zaufanie');
  assert.deepEqual(dossier.inventory, ['Kopia planu']);
});

test('old saves with a bare choice id still print a real decision', () => {
  const state = { ...createInitialState(), choices: [{ id: 'share-map' }] };
  const dossier = buildDossier(world, state);
  assert.equal(dossier.decisions.length, 1);
  assert.equal(dossier.decisions[0].label, 'Opublikować mapę i oddać historię mieszkańcom.');
  assert.equal(dossier.decisions[0].mission, 'MISJA 04 · Ulica Pięciu Głosów', 'the graph is searched when the log has no mission');
  assert.equal(dossier.decisions[0].scene, 'Co zostawimy po sobie?');
});

test('the dossier can be read as text without losing a line', () => {
  const state = { ...createInitialState(), flags: { final_choice: 'shared', story_complete: true }, completedMissions: ['prologue'] };
  const text = dossierText(buildDossier(world, state, { now: '2026-12-09' }));
  assert.match(text, /FIVE VOICES/);
  assert.match(text, /ZAKOŃCZENIE: mapa opublikowana/);
  assert.match(text, /PRZEBIEG/);
  assert.match(text, /DROGA/);
  assert.match(text, /GŁOSY/);
  assert.equal(/undefined|null|NaN/.test(text), false, text.slice(0, 200));
  assert.equal(polishDate('nope'), '');
});

// ── Codex bridge: a clue card can offer its own reconstruction ─────────────
test('the codex bridge offers a plate honestly, or nothing at all', () => {
  const districtPlate = { id: 'wola-plate', city: 'warsaw', district: 'wola', districtLabel: 'Wola', title: 'Zajezdnia', variants: [{ key: 'historical', label: 'Historyczna', file: 'a.jpg' }] };
  const cityPlate = { ...districtPlate, id: 'city-plate', district: 'srodmiescie', districtLabel: 'Śródmieście' };
  const offers = bridgeOffer([districtPlate, cityPlate], { city: 'warsaw', district: 'wola' });
  assert.equal(offers.matched, 'district');
  assert.equal(offers.plateId, 'wola-plate');
  assert.match(offers.label, /Zobacz po odbudowie/);
  assert.match(offers.note, /Wola/);
  assert.match(offers.note, /hipoteza, nie dokumentacja/);
  const fallback = bridgeOffer([cityPlate], { city: 'warsaw', district: 'wola' });
  assert.equal(fallback.matched, 'city');
  assert.match(fallback.label, /archiwum miasta/);
  assert.match(fallback.note, /lokalizacja do potwierdzenia/);
  assert.equal(bridgeOffer([], { district: 'wola' }), null, 'no catalogue, no promise');
  assert.equal(bridgeOffer(null, { district: 'wola' }), null);
});

test('every codex place carries the district key the bridge needs', () => {
  const codex = buildCodex(world, createInitialState(), []);
  const atlasPlaces = getAtlasPlaces(world, createInitialState());
  assert.equal(codex.places.length, atlasPlaces.length);
  for (const place of codex.places) {
    const atlas = atlasPlaces.find(item => item.id === place.id);
    assert.equal(place.districtKey, atlas.districtKey, `${place.id} keeps its district key`);
  }
  assert.equal(codex.places.find(place => place.id === 'zajezdnia').districtKey, 'wola');
});
