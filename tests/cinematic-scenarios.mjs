// Scenariusze przebiegów — cała gra przechodzona jak przez gracza, na silnikach.
//
// Ten zestaw nie klika w obrazki: prowadzi StoryEngine przez każdy możliwy
// przebieg (obie trasy, obie odpowiedzi szyfru, wszystkie cztery finały),
// sprawdza bramki wyborów, cele, warianty dialogu, cofanie, zapis i linki
// głębokie — a na końcu odpala prawdziwy app.js w jsdom i przechodzi grę
// jeszcze raz klikając, żeby wychwycić błędy warstwy widoku.
//
// Uruchomienie: node tests/cinematic-scenarios.mjs

import fs from 'node:fs';
import path from 'node:path';
import { world, validateWorld } from '../cinematic/js/data.js';
import { createInitialState, objectiveProgress } from '../cinematic/js/engines/state-engine.js';
import { StoryEngine } from '../cinematic/js/engines/story-engine.js';
import { canChoose } from '../cinematic/js/engines/choice-engine.js';
import { canDeduce } from '../cinematic/js/engines/evidence-engine.js';
import { isMissionUnlocked, getMissionStatus } from '../cinematic/js/engines/mission-engine.js';
import { resolveDialogue } from '../cinematic/js/engines/dialogue-engine.js';
import { getScene, resolveConditionalText } from '../cinematic/js/engines/scene-engine.js';
import { getSituation } from '../cinematic/js/engines/situation-engine.js';
import { buildCredits, endingLine, finalChoiceLabel } from '../cinematic/js/engines/credits-engine.js';
import { buildDossier, dossierText } from '../cinematic/js/engines/dossier-engine.js';
import { endingOptions, recordEnding, readCollection, writeCollection, buildRunGraph, buildEndingCatalog, serializeSave, parseSave } from '../cinematic/js/engines/endings-engine.js';
import { migrateSave } from '../cinematic/js/engines/save-engine.js';
import { buildEndingCard, seedDeepLinkState, parseDeepLink } from '../cinematic/js/engines/ending-card-engine.js';
import { resolveNarration, resolveDialogueAudio, dialogueFile } from '../cinematic/js/engines/narration-engine.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

// ── pomocniki przebiegu ────────────────────────────────────────────────────
const newRun = () => new StoryEngine(world, createInitialState());
const choiceIn = (scene, id) => (scene.choices || []).find(choice => choice.id === id);
const lineOf = (scene, state) => resolveDialogue(scene, state);
const playedChoices = new Set();
const seenStates = [];
// Mały schowek zamiast localStorage — archiwum zakończeń działa w czystym node.
const memoryStorage = {
  data: {},
  getItem(key) { return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null; },
  setItem(key, value) { this.data[key] = String(value); },
};

function snapshot(engine, label) {
  seenStates.push({ label, state: structuredClone(engine.state) });
}

function walkTo(engine, sceneId, { inspect = true } = {}) {
  for (let guard = 0; guard < 40; guard += 1) {
    const scene = getScene(world, engine.state);
    if (scene.id === sceneId) return scene;
    if (inspect && scene.inspect && !engine.state.flags[scene.inspect.flag]) engine.inspect();
    if (!engine.advance()) return getScene(world, engine.state);
  }
  throw new Error(`walkTo: nie doszedłem do ${sceneId}`);
}

function choose(engine, sceneId, choiceId) {
  const scene = walkTo(engine, sceneId);
  const choice = choiceIn(scene, choiceId);
  if (!choice) throw new Error(`choose: brak wyboru ${choiceId} w ${sceneId}`);
  const ok = engine.choose(choice);
  if (ok) playedChoices.add(choiceId);
  return ok;
}

// ── 0. spójność danych i synchronizacja z nagraniami ───────────────────────
check('validateWorld nie zgłasza błędów grafu', validateWorld(world).length === 0, validateWorld(world).join(' | '));

const parseSheet = file => {
  const rows = [];
  let key = null;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const head = line.match(/^== \S+ (\S+) -> /);
    if (head) { key = head[1]; continue; }
    if (key && line.trim() && !line.startsWith('#')) { rows.push([key, line.trim()]); key = null; }
  }
  return rows;
};
const sheets = {
  narrator: parseSheet('cinematic/voice/scripts/narrator-voice-11.txt'),
  ZOSIA: parseSheet('cinematic/voice/scripts/zosia-voice-13.txt'),
  HALINA: parseSheet('cinematic/voice/scripts/halina-voice-14.txt'),
  KUBA: parseSheet('cinematic/voice/scripts/kuba-voice-12.txt'),
  ANTEK: parseSheet('cinematic/voice/scripts/antek-voice-09.txt'),
};
const allScenes = Object.values(world.missions).flatMap(mission => mission.scenes);
const sceneById = new Map(allScenes.map(scene => [scene.id, scene]));

{
  let drift = [];
  for (const [key, text] of sheets.narrator) {
    const scene = sceneById.get(key);
    if (!scene) { drift.push(`narrator ${key}: brak sceny`); continue; }
    if (scene.text !== text) drift.push(`narrator ${key}: tekst sceny rozjechał się z nagraniem`);
  }
  for (const scene of allScenes) {
    if (!sheets.narrator.some(([key, text]) => key === scene.id && text === scene.text)) drift.push(`narrator: ${scene.id} nie jest w skrypcie 1:1`);
  }
  for (const [speaker, rows] of Object.entries(sheets)) {
    if (speaker === 'narrator') continue;
    for (const [key, text] of rows) {
      const [id, variant] = key.split('#v');
      const scene = sceneById.get(id);
      const dialogue = scene?.dialogue;
      const index = variant ? Number(variant) - 1 : -1;
      const line = index < 0 ? dialogue : dialogue?.variants?.[index];
      const owner = line ? (line.speaker || dialogue.speaker) : '';
      if (!line) drift.push(`${speaker} ${key}: wariant nie istnieje w data.js`);
      else if (line.text !== text) drift.push(`${speaker} ${key}: tekst rozjechał się z nagraniem`);
      else if (owner !== speaker) drift.push(`${speaker} ${key}: mówi ${owner}`);
    }
  }
  check('każda linia w skryptach głosu to dokładnie tekst z data.js (zero dryfu)', drift.length === 0, drift.join(' | '));
}

// ── 1. trasa archiwum → szyfr 3–2–4 → finał z Haliną ──────────────────────
{
  const engine = newRun();
  engine.start();
  const intro1 = getScene(world, engine.state);
  const situation = getSituation(world, engine.state, world.missions.prologue, intro1);
  check('sc1: start w prologu, pasek sytuacji mówi 01/03', situation.beat === '01 / 03' && situation.phase.id === 'night', situation.beat);
  engine.inspect();
  walkTo(engine, 'intro-2'); engine.inspect();
  check('sc1: oba ślady przystanku zdobyte', Boolean(engine.state.flags.found_stop && engine.state.flags.found_map_line));
  check('sc1: dedukcja trasy możliwa dopiero po obu śladach', canDeduce(world.deductions[0], ['found_stop', 'found_map_line'], engine.state));
  engine.deduce('route-memory', ['found_stop', 'found_map_line']);
  check('sc1: dedukcja zapisana', Boolean(engine.state.flags.deduction_route));

  walkTo(engine, 'intro-choice', { inspect: false });
  check('sc1: oba wybory prologu otwarte', canChoose(choiceIn(getScene(world, engine.state), 'trust-halina'), engine.state, world));
  choose(engine, 'intro-choice', 'trust-halina');
  check('sc1: prolog skończony, archiwum odblokowane', engine.state.missionId === 'archive'
    && getMissionStatus('prologue', world, engine.state) === 'completed'
    && isMissionUnlocked('archive', world, engine.state));
  check('sc1: relacje po wyborze (Halina +1, Nina −1)', engine.state.relationships.halina === 1 && engine.state.relationships.nina === -1);
  check('sc1: żeton w ekwipunku', engine.state.inventory.includes('Mosiężny żeton'));

  const archive1 = walkTo(engine, 'archive-1', { inspect: false });
  const archive1Line = lineOf(archive1, engine.state);
  check('sc1: Halina reaguje na dedukcję trasy', archive1Line.variantIndex === 1 && archive1Line.speaker === 'HALINA', `v${archive1Line.variantIndex}`);
  engine.inspect();
  walkTo(engine, 'archive-2', { inspect: false });
  check('sc1: wariant bazowy, zanim data spotka rytm', lineOf(getScene(world, engine.state), engine.state).variantIndex === 0);
  engine.inspect();
  const objectives = objectiveProgress(world.missions.archive, engine.state);
  check('sc1: cele archiwum liczą szufladę i datę', objectives.find(o => o.id === 'archive-drawer').done && objectives.find(o => o.id === 'archive-secret').done && !objectives.find(o => o.id === 'archive-photo').done);
  choose(engine, 'archive-2', 'copy-map');
  check('sc1: dowód mapy, Halina na +2', engine.state.flags.archive_evidence === 'map' && engine.state.relationships.halina === 2);
  check('sc1: szyfr odblokowany po dowodzie', getMissionStatus('cipher', world, engine.state) === 'available');

  const cipher1 = walkTo(engine, 'cipher-1', { inspect: false });
  check('sc1: Zosia przypomina dedukcję trasy', lineOf(cipher1, engine.state).variantIndex === 1);
  engine.inspect();
  engine.deduce('tomorrow-proof', ['future_date', 'cipher_hint']);
  check('sc1: dedukcja jutra podniosła zaufanie Haliny do 3', engine.state.flags.deduction_future && engine.state.relationships.halina === 3);
  const cipherChoice = walkTo(engine, 'cipher-choice', { inspect: false });
  check('sc1: bez rytmu nie ma dedukcji godziny', !canDeduce(world.deductions[2], ['bell_rhythm', 'clock_found'], engine.state));
  engine.inspect();
  check('sc1: „3–2–4 z dowodem” zablokowane na trasie bez zajezdni', !canChoose(choiceIn(cipherChoice, 'code-324-deduced'), engine.state, world));
  check('sc1: pozostałe odpowiedzi szyfru otwarte', canChoose(choiceIn(cipherChoice, 'code-324'), engine.state, world) && canChoose(choiceIn(cipherChoice, 'code-342'), engine.state, world));
  check('sc1: podpowiedź szyfru niepewna bez dedukcji', resolveConditionalText(cipherChoice.conditionText, engine.state).includes('niepewna'));

  choose(engine, 'cipher-choice', 'code-324');
  check('sc1: szyfr rozwiązany rytmem, świt odblokowany', engine.state.flags.cipher_solved === true && engine.state.flags.ending === 'open' && isMissionUnlocked('dawn', world, engine.state));

  const dawn1 = walkTo(engine, 'dawn-1', { inspect: false });
  check('sc1: tekst świtu zgadza się z otwartymi drzwiami', resolveConditionalText(dawn1.conditionText, engine.state).startsWith('Żeton dotyka mapy'), resolveConditionalText(dawn1.conditionText, engine.state).slice(0, 40));
  const dawn1Line = lineOf(dawn1, engine.state);
  check('sc1: Zosia mówi o jutrze (wariant 1)', dawn1Line.variantIndex === 1 && dawn1Line.speaker === 'ZOSIA', `v${dawn1Line.variantIndex}`);
  walkTo(engine, 'dawn-choice', { inspect: false });
  const finale = lineOf(getScene(world, engine.state), engine.state);
  check('sc1: w finale mówi Halina (wariant 1)', finale.variantIndex === 1 && finale.speaker === 'HALINA', `v${finale.variantIndex} ${finale.speaker}`);
  check('sc1: warunkowy tekst finału o kopii Haliny', resolveConditionalText(getScene(world, engine.state).conditionText, engine.state).startsWith('Halina przekazuje'));

  const finaleScene = getScene(world, engine.state);
  check('sc1: finał z Haliną odblokowany, księga Kuby nie', canChoose(choiceIn(finaleScene, 'archive-record'), engine.state, world) && !canChoose(choiceIn(finaleScene, 'workshop-ledger'), engine.state, world));
  snapshot(engine, 'sc1-przed-finalem');
  choose(engine, 'dawn-choice', 'archive-record');
  check('sc1: koniec — rejestr ujawniony', engine.state.flags.story_complete === true && engine.state.flags.final_choice === 'archive-record');

  const credits = buildCredits(world, engine.state);
  check('sc1: napisy mówią 4/5 misji, archiwum i szyfr z kasety', credits.stats.missions === 4 && credits.stats.totalMissions === 5 && credits.sections[0].lines.find(([k]) => k === 'TRASA')[1] === 'archiwum' && credits.sections[0].lines.find(([k]) => k === 'SZYFR')[1].includes('kasety'), JSON.stringify(credits.stats));
  check('sc1: napisy liczą 2 z 3 dedukcji i 8 tropów', credits.stats.deductions === 2 && credits.stats.totalDeductions === 3 && credits.stats.clues === 8, JSON.stringify(credits.stats));
  const dossier = buildDossier(world, engine.state);
  const dossierPlain = dossierText(dossier);
  check('sc1: dziennik sprawy bez „undefined” i z finałem', !/undefined|NaN/.test(dossierPlain) && dossierPlain.includes('rejestr Haliny ujawniony'));
  const card = buildEndingCard(world, engine.state, { baseUrl: 'https://example.test/05/cinematic/' });
  check('sc1: karta końcowa niesie link z finałem', card.shareUrl.includes('ending=archive-record') && card.filename.includes('archive-record'));
  const graph = buildRunGraph(world, engine.state);
  check('sc1: graf przebiegu ma 3 z 5 krawędzi', graph.edges.filter(edge => edge.taken).length === 3 && graph.edges.find(edge => edge.from === 'prologue' && edge.to === 'depot').taken === false);

  writeCollection({ version: 1, items: [] }, memoryStorage);
  recordEnding(engine.state, 1000, memoryStorage);
  const collection = readCollection(memoryStorage);
  check('sc1: finał trafia do archiwum zakończeń', collection.items.length === 1 && collection.items[0].key === 'archive-record');
  check('sc1: katalog zakończeń oznacza znaleziony', buildEndingCatalog(world, collection).find(item => item.key === 'archive-record').found === true);
}

// ── 2. trasa zajezdnia → zły rytm → ukryta mapa ───────────────────────────
{
  const engine = newRun();
  engine.start();
  engine.inspect(); walkTo(engine, 'intro-2'); engine.inspect();
  choose(engine, 'intro-choice', 'follow-bell');
  check('sc2: trasa zajezdni (Kuba +1, Halina −1)', engine.state.flags.route === 'depot' && engine.state.relationships.kuba === 1 && engine.state.relationships.halina === -1);
  const depot1 = walkTo(engine, 'depot-1', { inspect: false });
  check('sc2: Kuba mówi w zajezdni', lineOf(depot1, engine.state).speaker === 'KUBA');
  engine.inspect();
  walkTo(engine, 'depot-2'); engine.inspect();
  choose(engine, 'depot-choice', 'place-token');
  check('sc2: żeton na torach, Kuba na +2', engine.state.flags.token_on_tracks && engine.state.relationships.kuba === 2 && engine.state.flags.depot_evidence === 'token');

  const cipher1 = walkTo(engine, 'cipher-1', { inspect: false });
  check('sc2: bez dedukcji Zosia mówi linię bazową', lineOf(cipher1, engine.state).variantIndex === 0);
  engine.inspect();
  walkTo(engine, 'cipher-choice'); engine.inspect();
  check('sc2: „rytm jako dowód” wymaga dedukcji godziny', !canChoose(choiceIn(getScene(world, engine.state), 'code-324-deduced'), engine.state, world));
  choose(engine, 'cipher-choice', 'code-342');
  check('sc2: zły rytm — zejście bokiem', engine.state.flags.cipher_solved === false && engine.state.flags.ending === 'detour');

  const dawn1 = walkTo(engine, 'dawn-1', { inspect: false });
  check('sc2: tekst świtu przy złym rytmie mówi o bocznym wyjściu', resolveConditionalText(dawn1.conditionText, engine.state).includes('bocznego wyjścia'));
  const dawn1Line = lineOf(dawn1, engine.state);
  check('sc2: bez dedukcji i bez zaufania przemawia wariant 5 (dzwonek zajezdni)', dawn1Line.variantIndex === 5 && dawn1Line.speaker === 'ZOSIA', `v${dawn1Line.variantIndex}`);
  const finale = getScene(world, engine.state);
  walkTo(engine, 'dawn-choice', { inspect: false });
  check('sc2: po złym rytmie Kuba ma 1 — księga niedostępna', !canChoose(choiceIn(getScene(world, engine.state), 'workshop-ledger'), engine.state, world) && engine.state.relationships.kuba === 1);
  check('sc2: zwykłe finały otwarte', canChoose(choiceIn(getScene(world, engine.state), 'share-map'), engine.state, world) && canChoose(choiceIn(getScene(world, engine.state), 'keep-secret'), engine.state, world));
  snapshot(engine, 'sc2-przed-finalem');
  choose(engine, 'dawn-choice', 'keep-secret');
  check('sc2: mapa ukryta', engine.state.flags.final_choice === 'hidden');
  const credits = buildCredits(world, engine.state);
  check('sc2: napisy przyznają się do własnej drogi', credits.sections[0].lines.find(([k]) => k === 'SZYFR')[1].includes('własna droga') && credits.ending.label === 'mapa zachowana w tajemnicy');
  check('sc2: linia finału o tajemnicy', endingLine('hidden').includes('tajemnicy'));
}

// ── 3. trasa zajezdnia → szyfr odczytany z dowodem → księga dziadka ───────
{
  const engine = newRun();
  engine.start();
  engine.inspect(); walkTo(engine, 'intro-2'); engine.inspect();
  choose(engine, 'intro-choice', 'follow-bell');
  walkTo(engine, 'depot-1'); engine.inspect();
  walkTo(engine, 'depot-2'); engine.inspect();
  choose(engine, 'depot-choice', 'place-token');
  walkTo(engine, 'cipher-1'); engine.inspect();
  const cipherChoice = walkTo(engine, 'cipher-choice', { inspect: false });
  engine.inspect();
  check('sc3: po zegarze dedukcja godziny gotowa', canDeduce(world.deductions[2], ['bell_rhythm', 'clock_found'], engine.state));
  engine.deduce('rhythm-clock', ['bell_rhythm', 'clock_found']);
  check('sc3: „3–2–4 z dowodem” odblokowane po dedukcji', canChoose(choiceIn(cipherChoice, 'code-324-deduced'), engine.state, world));
  check('sc3: podpowiedź szyfru potwierdzona', resolveConditionalText(cipherChoice.conditionText, engine.state).includes('potwierdzona'));
  check('sc3: Zosia przypomina połączenie dzwonka z zegarem', lineOf(cipherChoice, engine.state).variantIndex === 1);
  choose(engine, 'cipher-choice', 'code-324-deduced');
  check('sc3: szyfr metodą dedukcji', engine.state.flags.cipher_method === 'deduced' && engine.state.relationships.antek === 2);
  const dawn1 = walkTo(engine, 'dawn-1', { inspect: false });
  check('sc3: wariant 2 — wszyscy usłyszeli ten sam rytm', lineOf(dawn1, engine.state).variantIndex === 2, `v${lineOf(dawn1, engine.state).variantIndex}`);
  walkTo(engine, 'dawn-choice', { inspect: false });
  const finale = getScene(world, engine.state);
  check('sc3: Kuba rozkłada księgę (wariant 2)', lineOf(finale, engine.state).variantIndex === 2 && lineOf(finale, engine.state).speaker === 'KUBA');
  check('sc3: księga dziadka dostępna', canChoose(choiceIn(finale, 'workshop-ledger'), engine.state, world));
  snapshot(engine, 'sc3-przed-finalem');
  choose(engine, 'dawn-choice', 'workshop-ledger');
  check('sc3: finał — księga oddana mieszkańcom', engine.state.flags.final_choice === 'workshop-ledger' && engine.state.flags.workshop_public === true);
  check('sc3: etykieta finału', finalChoiceLabel('workshop-ledger') === 'księga dziadka oddana mieszkańcom');
}

// ── 4. trasa archiwum ze zdjęciem → mapa opublikowana ─────────────────────
{
  const engine = newRun();
  engine.start();
  engine.inspect(); walkTo(engine, 'intro-2'); engine.inspect();
  choose(engine, 'intro-choice', 'trust-halina');
  const archive1 = walkTo(engine, 'archive-1', { inspect: false });
  check('sc4: bez dedukcji, ale z zaufaniem — wariant 2 Haliny', lineOf(archive1, engine.state).variantIndex === 2);
  engine.inspect();
  walkTo(engine, 'archive-2'); engine.inspect();
  choose(engine, 'archive-2', 'take-photo');
  check('sc4: fotografia zabrana, Halina na 0', engine.state.flags.archive_evidence === 'photo' && engine.state.relationships.halina === 0);
  walkTo(engine, 'cipher-1'); engine.inspect();
  walkTo(engine, 'cipher-choice'); engine.inspect();
  choose(engine, 'cipher-choice', 'code-324');
  const dawn1 = walkTo(engine, 'dawn-1', { inspect: false });
  check('sc4: bez dedukcji i bez progu zaufania — linia bazowa Zosi', lineOf(dawn1, engine.state).variantIndex === 0);
  walkTo(engine, 'dawn-choice', { inspect: false });
  snapshot(engine, 'sc4-przed-finalem');
  choose(engine, 'dawn-choice', 'share-map');
  check('sc4: mapa opublikowana', engine.state.flags.final_choice === 'shared');
  check('sc4: relacje sumują się z przebiegu', engine.state.relationships.halina === 0 && engine.state.relationships.zosia === 1 && engine.state.relationships.nina === 0);
}

// ── 4b. odpowiedź dzwonkiem — ostatni nierozegrany wybór ──────────────────
{
  const engine = newRun();
  engine.start();
  walkTo(engine, 'intro-2'); engine.inspect();
  choose(engine, 'intro-choice', 'follow-bell');
  walkTo(engine, 'depot-2');
  choose(engine, 'depot-choice', 'ring-bell');
  check('sc4b: odpowiedź dzwonkiem zapisana', engine.state.flags.bell_answered === true
    && engine.state.flags.depot_evidence === 'bell'
    && engine.state.inventory.includes('Rytm tramwaju')
    && engine.state.relationships.antek === 1);
}

// ── 5. scenariusz powrotu: cofanie, mapa misji, powrót do wariantu ────────
{
  const engine = newRun();
  engine.start();
  engine.inspect(); walkTo(engine, 'intro-2'); engine.inspect();
  choose(engine, 'intro-choice', 'trust-halina');
  walkTo(engine, 'archive-1'); engine.inspect();
  walkTo(engine, 'archive-2'); engine.inspect();
  choose(engine, 'archive-2', 'copy-map');
  check('sc5: cofanie przywraca stan sprzed wyboru', engine.back() === true
    && getScene(world, engine.state).id === 'archive-2'
    && engine.state.flags.archive_evidence === undefined
    && engine.state.relationships.halina === 1
    && !isMissionUnlocked('cipher', world, engine.state));
  check('sc5: cofanie zdejmuje też ślad', engine.back() === true && engine.state.flags.future_date === undefined);
  // Powrót przez mapę misji nie kasuje wiedzy: wariant archiwum z dedukcją
  // jutra jest osiągalny po powrocie do archiwum z szyfru.
  engine.inspect();
  choose(engine, 'archive-2', 'copy-map');
  walkTo(engine, 'cipher-1'); engine.inspect();
  engine.deduce('tomorrow-proof', ['future_date', 'cipher_hint']);
  check('sc5: skok na archiwum z mapy misji działa', engine.jumpToMission('archive') === true);
  walkTo(engine, 'archive-2', { inspect: false });
  const revisited = lineOf(getScene(world, engine.state), engine.state);
  check('sc5: po powrocie Halina mówi o dacie z rytmem (wariant 1)', revisited.variantIndex === 1 && revisited.text.includes('Połączyliście datę z rytmem'), `v${revisited.variantIndex}`);
  check('sc5: skok do zamkniętej misji odrzucony', newRun().jumpToMission('dawn') === false);
}

// ── 6. zapis: serializacja, powrót, migracja starego zapisu ───────────────
{
  const engine = newRun();
  engine.start();
  engine.inspect(); walkTo(engine, 'intro-2'); engine.inspect();
  choose(engine, 'intro-choice', 'follow-bell');
  const saved = serializeSave(engine.state);
  const restored = parseSave(saved);
  check('sc6: zapis wraca bez zmian', JSON.stringify(restored) === JSON.stringify(engine.state));
  check('sc6: obcy plik nie jest zapisem', parseSave('{"hello":"world"}') === null && parseSave('nie json') === null);
  const legacy = migrateSave({ node: 'archive', inventory: ['Stara fotografia'], history: [], trust: 2 });
  check('sc6: stary zapis migruje do misji archiwum', legacy.missionId === 'archive' && legacy.inventory.includes('Stara fotografia') && legacy.relationships.nina === 2);
}

// ── 7. linki głębokie: każdy finał grywalny od pierwszej sceny ────────────
{
  const endings = endingOptions(world);
  check('sc7: katalog kończy czterema finałami', endings.length === 4, endings.map(item => item.key).join(','));
  for (const option of endings) {
    const link = parseDeepLink(`?mission=dawn&scene=dawn-choice&ending=${option.key}`, world);
    const state = seedDeepLinkState(createInitialState(), link, world);
    const scene = getScene(world, state);
    const choice = choiceIn(scene, option.id);
    check(`sc7: ${option.key} — wybór gotowy od razu`, scene.id === 'dawn-choice' && canChoose(choice, state, world));
    check(`sc7: ${option.key} — przeszłość trasy odblokowana`, isMissionUnlocked('cipher', world, state) && isMissionUnlocked('dawn', world, state));
  }
  const halinaLink = seedDeepLinkState(createInitialState(), parseDeepLink('?mission=dawn&scene=dawn-choice&ending=archive-record', world), world);
  check('sc7: pożyczony finał Haliny ma jej warunek tekstu (trusted_halina)', resolveConditionalText(getScene(world, halinaLink).conditionText, halinaLink).startsWith('Halina przekazuje'));
  check('sc7: pożyczony finał Haliny mówi jej głosem', lineOf(getScene(world, halinaLink), halinaLink).speaker === 'HALINA');
  const kubaLink = seedDeepLinkState(createInitialState(), parseDeepLink('?mission=dawn&scene=dawn-choice&ending=workshop-ledger', world), world);
  check('sc7: pożyczony finał Kuby mówi jego głosem', lineOf(getScene(world, kubaLink), kubaLink).speaker === 'KUBA');
  check('sc7: obcy finał jest ignorowany', seedDeepLinkState(createInitialState(), parseDeepLink('?mission=dawn&ending=wizard', world), world).flags.final_choice === undefined);
}

// ── 8. macierz wariantów dialogu: każdy nagrany wariant jest osiągalny ────
{
  const fixture = (flags, relationships = {}) => ({
    ...createInitialState(),
    flags: { ...flags },
    relationships: { ...createInitialState().relationships, ...relationships },
  });
  const cases = [
    ['archive-1', 1, fixture({ deduction_route: true }), 'HALINA'],
    ['archive-1', 2, fixture({ route: 'archive' }, { halina: 1 }), 'HALINA'],
    ['archive-2', 1, fixture({ deduction_future: true }), 'HALINA'],
    ['cipher-1', 1, fixture({ deduction_route: true }), 'ZOSIA'],
    ['cipher-1', 2, fixture({ deduction_future: true }), 'ZOSIA'],
    ['cipher-choice', 1, fixture({ deduction_timing: true }), 'ZOSIA'],
    ['dawn-1', 1, fixture({ deduction_future: true }), 'ZOSIA'],
    ['dawn-1', 2, fixture({ deduction_timing: true }), 'ZOSIA'],
    ['dawn-1', 3, fixture({ route: 'archive', archive_evidence: 'map', future_date: true }, { halina: 2 }), 'HALINA'],
    ['dawn-1', 4, fixture({ route: 'depot', token_on_tracks: true }, { kuba: 2 }), 'KUBA'],
    ['dawn-1', 5, fixture({ route: 'depot' }), 'ZOSIA'],
    ['dawn-choice', 1, fixture({ route: 'archive', archive_evidence: 'map', future_date: true }, { halina: 2 }), 'HALINA'],
    ['dawn-choice', 2, fixture({ route: 'depot', token_on_tracks: true }, { kuba: 2 }), 'KUBA'],
  ];
  for (const [sceneId, variantIndex, state, speaker] of cases) {
    const scene = sceneById.get(sceneId);
    const line = lineOf(scene, state);
    check(`wariant ${sceneId}#v${variantIndex} wchodzi dokładnie w tym stanie (${speaker})`, line.variantIndex === variantIndex && line.speaker === speaker, `v${line.variantIndex} ${line.speaker}`);
    const [sheetSpeaker] = Object.entries(sheets).find(([, rows]) => rows.some(([key, text]) => key === `${sceneId}#v${variantIndex}` && text === line.text)) || ['?'];
    check(`wariant ${sceneId}#v${variantIndex} brzmi jak nagranie`, sheetSpeaker === speaker, sheetSpeaker);
    const audio = resolveDialogueAudio({ preference: 'ai', speaker: line.speaker, sceneId, variantIndex });
    check(`wariant ${sceneId}#v${variantIndex} ma właściwy klucz nagrania`, audio.file === dialogueFile(speaker, sceneId, variantIndex) && audio.file.endsWith(`-v${variantIndex}.mp3`), audio.file);
  }
  // Priorytet: pierwszy pasujący wariant wygrywa (dedukcja przed linią postaci).
  check('priorytet wariantów: dedukcja jutra przed linią Haliny', lineOf(sceneById.get('dawn-1'), fixture({ deduction_future: true, route: 'archive', archive_evidence: 'map', future_date: true }, { halina: 2 })).variantIndex === 1);
}

// ── 9. lektor: tryby narracji i uczciwy fallback ──────────────────────────
{
  check('lektor czyta scenę po scenie', resolveNarration({ preference: 'ai', sceneId: 'dawn-1', missionAudio: 'game-ending.mp3' }).kind === 'scene');
  check('tryb misji gra nagranie misji', resolveNarration({ preference: 'mission', sceneId: 'dawn-1', missionAudio: 'game-ending.mp3' }).kind === 'mission');
  check('wyłączona narracja to cisza', resolveNarration({ preference: 'off', sceneId: 'dawn-1', missionAudio: 'game-ending.mp3' }).kind === 'silent');
}

// ── 10. każdy wybór w grze został rozegrany w tych scenariuszach ──────────
{
  const allChoices = Object.values(world.missions).flatMap(mission => mission.scenes.flatMap(scene => (scene.choices || []).map(choice => choice.id)));
  const missing = allChoices.filter(id => !playedChoices.has(id));
  check('wszystkie wybory gry rozegrane (lub objęte fixtures)', missing.length === 0, missing.join(','));
}

// ── 11. app.js w jsdom: komunikaty finału, TRASA, ponowne nagrywanie ──────
{
  const { JSDOM } = await import('jsdom');
  const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
  const dom = new JSDOM(html, { url: 'http://localhost/cinematic/?mission=dawn&scene=dawn-choice&ending=shared', pretendToBeVisual: true });
  const { window } = dom;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.localStorage = window.localStorage;
  globalThis.HTMLElement = window.HTMLElement;
  globalThis.Element = window.Element;
  globalThis.Node = window.Node;
  globalThis.location = window.location;
  globalThis.history = window.history;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.innerWidth = 1440;
  globalThis.innerHeight = 900;
  globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
  globalThis.Image = class { constructor() { this.complete = false; } set src(value) { this._src = value; } get src() { return this._src; } };
  window.HTMLMediaElement.prototype.play = () => Promise.resolve();
  window.HTMLMediaElement.prototype.pause = () => {};
  globalThis.Audio = class {
    constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  };
  globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });
  window.confirm = () => true;
  globalThis.confirm = () => true;
  // Zapis z reducedMotion: animacje tekstu nie blokują „Dalej”.
  const warm = createInitialState();
  warm.preferences = { ...warm.preferences, reducedMotion: true };
  window.localStorage.setItem('warsaw-cinematic-story-v1', JSON.stringify(warm));

  await import('../cinematic/js/app.js');
  const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
  const choiceButtons = () => [...document.querySelectorAll('#choiceList .choice-button')];
  const next = () => click(document.getElementById('nextButton'));
  const settle = () => new Promise(resolve => setTimeout(resolve, 30));

  click(document.getElementById('startButton'));
  await settle();
  check('app: pożyczony finał startuje w scenie wyboru', choiceButtons().length === 4);
  click(choiceButtons()[0]); // share-map
  await settle();
  check('app: komunikat finału mówi o opublikowanej mapie (regresja: flaga final_choice)', text('toast').includes('Mapa trafiła do mieszkańców'), text('toast'));
  check('app: podsumowanie uczciwie nazywa drogę wspólną (regresja: ternar trasy)', text('endingSummary').includes('drogę wspólną'), text('endingSummary').slice(0, 80));
  check('app: szczegóły finału mówią „droga wspólna”', text('endingDetails').includes('droga wspólna'));

  // Restart z ustawień i drugie przejście — drugi finał musi też trafić do archiwum.
  click(document.getElementById('restartButton'));
  await settle();
  check('app: po restarcie gra wraca na początek', text('sceneTitle').includes('Przystanek'), text('sceneTitle'));
  next(); await settle(); next(); await settle();
  click(choiceButtons()[0]); await settle(); // trust-halina
  next(); await settle();
  click(choiceButtons()[1]); await settle(); // copy-map
  next(); await settle();
  click(choiceButtons()[0]); await settle(); // code-324
  next(); await settle();
  click(choiceButtons()[1]); await settle(); // keep-secret
  check('app: drugi finał w tej samej sesji zostaje zapisany (regresja: endingRecorded)', text('toast').includes('Mapa pozostaje tajemnicą'), text('toast'));
  const collection = window.localStorage.getItem('warsaw-cinematic-endings-v1');
  const items = collection ? JSON.parse(collection).items : [];
  check('app: archiwum zakończeń ma dwa wpisy z jednej sesji', items.length === 2 && items[0].key === 'shared' && items[1].key === 'hidden', JSON.stringify(items.map(item => item.key)));

  dom.window.close();
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all scenario checks passed');
process.exit(0);
