import { world, layouts, palettes, fonts, media, validateWorld } from './data.js?v=15';
import { createInitialState, objectiveProgress } from './engines/state-engine.js?v=3';
import { loadState, clearSave } from './engines/save-engine.js?v=2';
import { StoryEngine } from './engines/story-engine.js?v=8';
import { SliderEngine } from './engines/slider-engine.js?v=11';
import { AudioEngine } from './engines/audio-engine.js?v=10';
import { presentDialogue, resolveDialogue as resolveSceneDialogue } from './engines/dialogue-engine.js?v=3';
import { getMissionStatus, isMissionUnlocked } from './engines/mission-engine.js?v=2';
import { getMission, getScene, resolveConditionalText } from './engines/scene-engine.js?v=9';
import { canChoose } from './engines/choice-engine.js?v=2';
import { getFoundEvidence, canDeduce } from './engines/evidence-engine.js?v=2';
import { relationshipTier, meetsRelationship } from './engines/relationship-engine.js?v=2';
import { getSituation, getStoryboard, getAtlasPlaces } from './engines/situation-engine.js?v=1';
import { Reveal } from './engines/reveal-engine.js?v=1';
import { SfxEngine, resolveCue } from './engines/sfx-engine.js?v=1';
import { PROJECTION, projectionMeta, describeTime } from './engines/projection-engine.js?v=1';
import { UiSoundEngine } from './engines/ui-sound-engine.js?v=1';
import { resolveNarration, resolveDialogueAudio, narrationCoverage, NARRATION_LABEL, NARRATION_HINT, NARRATION_PREFERENCES, normalisePreference } from './engines/narration-engine.js?v=2';
import { ScoreEngine, resolveScore } from './engines/score-engine.js?v=1';
import { normalizeCity, photoFor, photoCaption, coordinates, cityHref, galleryHref, CITY_SOURCE } from './engines/city-engine.js?v=2';
import { buildCredits, endingLine, finalChoiceLabel, routeLine } from './engines/credits-engine.js?v=1';
import { buildEndingCatalog, buildRunGraph, collectionSummary, recordEnding, readCollection, serializeSave, parseSave } from './engines/endings-engine.js?v=1';
import { buildTrailer, TRAILER_BEAT_MS } from './engines/trailer-engine.js?v=1';
import { buildCodex, codexTabs, searchCodex, PRECISION_LABEL } from './engines/codex-engine.js?v=2';
import { CONTROL_GROUPS, aliasKey, introHint } from './engines/controls-engine.js?v=1';
import { normalizeCatalog, pickPlate, bridgeOffer, archiveDeepLink, variantOf, plateCaption, MATCH_LABEL, BRIDGE_SOURCE, BRIDGE_HREF, BRIDGE_NOTE } from './engines/bridge-engine.js?v=3';
import { buildEndingCard, renderEndingCard, downloadEndingCard, parseDeepLink, seedDeepLinkState } from './engines/ending-card-engine.js?v=1';
import { buildSceneIndex, previewTarget, stepPreview, describePreview, previewState, isPreviewing, sceneAt } from './engines/director-engine.js?v=1';
import { buildDossier } from './engines/dossier-engine.js?v=1';
import { loadEdition, saveEdition, mergeEditions, setSceneText, setSceneImage, setSceneDialogue, clearSceneOverride, clearAllOverrides, countOverrides, applyEdition, originalOf, editionSnippet, buildDataJs, getOverride, setSceneHeader, setChoiceLabel, setDialogueVariant, setSceneInspect, setMissionHeader, originalMission, parseEdition, setMissionObjective } from './engines/edition-engine.js?v=6';

const $ = id => document.getElementById(id);
const el = Object.fromEntries(['introScreen','storyScreen','introImage','startButton','continueButton','missionLabel','sceneCounter','chapterNumber','chapterName','sceneCaption','captionKicker','captionText','narrative','sceneLocation','storyProgressLabel','sceneTitle','storyText','dialogue','dialogueSpeaker','dialogueText','choiceList','endingActions','endingSummary','endingDetails','replayButton','continueButtonStory','continueLabel','progressFill','previousButton','nextButton','inspectButton','clueNotice','missionDrawer','settingsDrawer','drawerBackdrop','journalTab','evidenceTab','evidenceCount','missionJournal','evidenceBoard','boardClues','boardInstruction','boardConnection','connectionFirst','connectionSecond','deductionOptions','deductionFeedback','missionDescription','missionLocation','missionCast','objectiveList','clueList','inventoryList','relationshipList','missionMap','saveStatus','layoutSelect','layoutNote','paletteSelect','fontMainSelect','fontHandSelect','textSizeSelect','motionToggle','autoSetting','autoSpeed','microControls','hudMicro','audioButton','captionsButton','autoButton','pauseButton','pauseOverlay','resumeButton','fullscreenButton','openMission','openSettings','restartButton','narrationAudio','dialogueAudio','dialoguePlay','toast','sceneImageA','sceneImageB','sceneVideo','sfxToggle','musicToggle','bridgeSection','bridgeCopy','bridgeStage','bridgeBefore','bridgeAfter','bridgeSlider','bridgeModes','bridgeNote','bridgeLink','bridgeHeading','situationStrip','sitPlace','sitPlaceValue','sitTime','sitTimeValue','sitPhase','sitPhaseIcon','sitPhaseValue','sitTension','sitTensionBars','sitTensionValue','sitEvidence','sitEvidenceValue','sitObjectives','sitObjectivesValue','openAtlas','atlasDrawer','atlasPins','atlasNow','atlasPlaces','storyboard','atlasFrame','atlasFrameImage','atlasFrameMeta','atlasFrameTitle','atlasFrameText','atlasFrameCity','atlasCityShot','atlasCityShotImage','atlasCityShotMeta','atlasCityShotCaption','clueNoticeText','mediaNotice','cluePhoto','cluePhotoImage','cluePhotoCaption','sceneArchive','sceneArchiveImage','sceneArchiveMeta','sceneArchiveCaption','sceneArchiveLink','sceneArchiveGallery','atlasCityShotGallery','trailerButton','trailerScreen','trailerShot','trailerKicker','trailerTitle','trailerText','trailerMeta','trailerFill','trailerPause','trailerNext','trailerCredits','trailerClose','openCodex','codexDrawer','codexTabs','codexSearch','codexSummary','codexBody','codexFoot','chapterCard','chapterCardKicker','chapterCardTitle','chapterCardCopy','chapterCardMeta','chapterCardSkip','creditsButton','creditsScreen','creditsVideo','creditsScroll','creditsClose','endingCardButton','shareRunButton','linkPreviewButton','directorShare','offlineNote','printSheet','printDossierButton','codexPrintButton','directorBar','introDirector','directorLabel','directorNote','directorPrev','directorNext','directorCounter','directorBrowse','directorExit','directorDrawer','directorList','directorFoot','openDirector','openEdition','editionDrawer','editionTitle','editionMeta','editionText','editionCurrent','editionCurrentImage','editionCurrentLabel','editionGrid','editionGridNote','editionSave','editionReset','editionExport','editionExportData','editionClearAll','editionStatus','editionDialogue','editionSpeaker','editionLine','editionScenes','editionSceneSearch','editionVariants','editionInspect','editionInspectItem','editionInspectClue','editionMission','editionMissionTitle','editionMissionChapter','editionMissionLocation','editionMissionDescription','editionObjectives','editionImport','editionImportFile','editionHeadTitle','editionHeadKicker','editionHeadLocation','editionHeadCaption','editionChoices','editionCustomFrame','editionAddFrame','editionUndo','editionRedo','directorEdit','introLink','introLinkText','linkReplayButton','linkIgnoreButton','cinemaToggle','openEndings','endingsCount','galleryButton','endingsDrawer','endingsSummary','runGraph','runGraphLegend','endingsList','exportSave','importSave','importFile','saveTransferStatus','endingsFoot','endingsBackdrop','controlsList','introHint','narrationSelect','narrationNote','projectionScreen','projectionVideo','projectionButton','projectionClose','projectionPlay','projectionKicker','projectionTitle','projectionNote','projectionMeta','projectionClock','projectionBar'].map(id => [id, $(id)]));

const initial = loadState() || createInitialState();
const hasSavedRun = Boolean(loadState());
let engine;
let paused = false;
let narrationAuto = false;
let activeDrawer = null;
// Edytor scen: lokalna warstwa edycji (localStorage) i warstwa efektywna
// (opublikowane world.sceneEditions + lokalna). Nakładanie na world robi
// edition-engine.applyEdition — dzięki temu tekst i kadr spójne są wszędzie.
let localEdition = loadEdition();
let edition = mergeEditions(world.sceneEditions, localEdition);
const editor = { sceneId: null, image: '', dirty: false };
// Historia edycji (undo/redo): snapshots lokalnej warstwy, maksymalnie 60 kroków.
let editionHistory = [localEdition];
let editionHistoryAt = 0;
let previewTimer = 0;
let shotCatalog = null; // null = jeszcze nie wczytano, [] = katalog niedostępny
let editionTiles = [];
let toastTimer = 0;
let selectedEvidence = [];
let renderSeq = 0;
let atlasSelected = null;
// Director mode: a preview target plus the state to come back to.
const director = { active: false, target: null, resume: null };
const prefersReducedMotion = () => Boolean(engine?.state?.preferences?.reducedMotion) || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const revealStory = new Reveal({ reducedMotion: prefersReducedMotion });
const revealLine = new Reveal({ reducedMotion: prefersReducedMotion });
const sfx = new SfxEngine({ createAudio: src => new Audio(media.sfx(src)), volume: world.soundscape?.volume ?? 0.16 });
const scoreFile = name => world.score?.[name] || '';
const score = new ScoreEngine({ createAudio: name => new Audio(media.music(scoreFile(name))), volume: world.score?.volume ?? 0.12, stepSize: 0.02 });
// Interface foley: a drawer, a page, a pencil, footsteps. Silenced by the same SFX switch.
const uiSound = new UiSoundEngine({ createAudio: src => new Audio(media.sfx(src)), volume: 0.32, gap: 140 });
const scoreTicker = setInterval(() => score.tick(), 90);
let lastSceneKey = '';
let lastTension = null;
let lastSfxOn = null;
const cityState = { places: null, loading: false };
const bridgeState = { plates: null, plate: null, matched: 'none', variant: 'historical', loading: false, placeId: '' };
function cityAnchor(place) {
  if (!place?.map?.id) return '';
  return `<span>W atlasie miasta</span> <b>${place.map.label}</b> <small>${PRECISION_LABEL[place.map.precision] || place.map.precision}</small>`
    + `<a href="../warsaw-map/?place=${encodeURIComponent(place.map.id)}" target="_blank" rel="noopener">Otwórz w WARSAW MAP ↗</a>`
    + `<a class="atlas-real-gallery" href="${galleryHref(place.map.id)}" target="_blank" rel="noopener">Galeria mediów ↗</a>`;
}

const sfxEnabled = () => engine.state.preferences.sfx !== false;
const musicEnabled = () => engine.state.preferences.music !== false;
const cinemaEnabled = () => engine.state.preferences.cinema !== false;
const shownChapters = new Set();
let endingRecorded = false;
let chapterTimer = 0;
function applyScore(situation) {
  const on = musicEnabled();
  score.setEnabled(on);
  if (!on) return;
  score.play(resolveScore(world, engine.state, situation));
  score.duck(Boolean(audioEngine.enabled));
}
function applySoundscape(mission, scene, situation) {
  const on = sfxEnabled();
  const sceneKey = `${engine.state.missionId}:${engine.state.sceneIndex}`;
  if (on !== lastSfxOn) {
    lastSfxOn = on;
    sfx.setEnabled(on);
    if (on) sfx.ambient(resolveCue(world, engine.state, mission, scene, situation, lastTension).ambient);
  }
  if (!on) { lastSceneKey = sceneKey; lastTension = situation.tension.level; return; }
  if (sceneKey === lastSceneKey) return;
  lastSceneKey = sceneKey;
  const cue = resolveCue(world, engine.state, mission, scene, situation, lastTension);
  lastTension = situation.tension.level;
  sfx.ambient(cue.ambient);
  if (cue.sting) sfx.sting(cue.sting);
}
async function loadCity() {
  if (cityState.loading || cityState.places) return cityState.places;
  if (typeof fetch !== 'function') { cityState.places = []; return cityState.places; }
  cityState.loading = true;
  try {
    const response = await fetch(CITY_SOURCE, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    cityState.places = normalizeCity(await response.json());
  } catch {
    cityState.places = [];
  }
  cityState.loading = false;
  const selected = getAtlasPlaces(world, engine.state).find(item => item.id === atlasSelected)
    || getAtlasPlaces(world, engine.state).find(item => item.active);
  if (selected) renderCityShot(selected);
  renderSceneArchive(getScene(world, engine.state));
  if (activeDrawer === 'codexDrawer') renderCodex();
  return cityState.places;
}
function renderCityShot(place) {
  const entry = photoFor(place, cityState.places);
  el.atlasCityShot.hidden = !entry;
  if (!entry) return;
  el.atlasCityShotImage.src = media.asset(entry.image);
  el.atlasCityShotImage.alt = `Archiwum miasta: ${entry.name}`;
  const coords = coordinates(entry);
  el.atlasCityShotMeta.textContent = `Archiwum miasta · ${entry.district}`;
  el.atlasCityShotCaption.textContent = `${photoCaption(entry)}${coords ? ` · ${coords}` : ''}`;
  el.atlasCityShotGallery.href = galleryHref(entry.id);
}
function renderSceneArchive(scene) {
  const place = getAtlasPlaces(world, engine.state).find(item => item.sceneId === scene?.id);
  const entry = photoFor(place, cityState.places);
  el.sceneArchive.hidden = !entry;
  if (!entry) return;
  el.sceneArchiveImage.src = media.asset(entry.image);
  el.sceneArchiveImage.alt = `Archiwum miasta: ${entry.name}`;
  el.sceneArchiveMeta.textContent = `Zdjęcie z archiwum miasta · ${entry.district}`;
  const coords = coordinates(entry);
  el.sceneArchiveCaption.textContent = `${entry.name}${coords ? ` · ${coords}` : ''} — kadr dokumentalny, nie scena gry`;
  el.sceneArchiveLink.href = cityHref(entry.id);
  el.sceneArchiveGallery.href = galleryHref(entry.id);
}
function syncChapterCard(mission) {
  // Missions are keyed by id in `world.missions`, so the state holds the key.
  // One card per mission per run: going back does not replay the title.
  const key = engine.state.missionId;
  if (director.active || !cinemaEnabled() || !mission || shownChapters.has(key)) return;
  shownChapters.add(key);
  el.chapterCardKicker.textContent = `ROZDZIAŁ ${mission.number}`;
  el.chapterCardTitle.textContent = mission.chapter || mission.title;
  el.chapterCardCopy.textContent = mission.title;
  el.chapterCardMeta.textContent = [mission.location, `${mission.scenes.length} scen`].filter(Boolean).join(' · ');
  el.chapterCard.hidden = false;
  syncModalState();
  clearTimeout(chapterTimer);
  chapterTimer = setTimeout(hideChapterCard, prefersReducedMotion() ? 1500 : 3600);
}
function hideChapterCard() {
  clearTimeout(chapterTimer);
  if (el.chapterCard.hidden) return;
  el.chapterCard.hidden = true;
  syncModalState();
}
function renderCredits(credits) {
  const inner = document.createElement('div');
  inner.className = 'credits-inner';
  const brand = document.createElement('p'); brand.className = 'credits-brand'; brand.textContent = credits.brand;
  const work = document.createElement('h2'); work.className = 'credits-work'; work.textContent = credits.work;
  const sub = document.createElement('p'); sub.className = 'credits-sub'; sub.textContent = credits.subtitles.join(' · ');
  inner.append(brand, work, sub);
  for (const section of credits.sections) {
    const block = document.createElement('section');
    block.className = 'credits-section';
    block.dataset.section = section.key;
    const heading = document.createElement('h3'); heading.textContent = section.title; block.append(heading);
    for (const [label, value] of section.lines) {
      const line = document.createElement('p'); line.className = 'credits-line';
      const key = document.createElement('small'); key.textContent = label;
      const text = document.createElement('b'); text.textContent = value;
      line.append(key, text); block.append(line);
    }
    inner.append(block);
  }
  const ending = document.createElement('p'); ending.className = 'credits-ending'; ending.id = 'creditsEnding'; ending.textContent = credits.ending.line;
  const thanks = document.createElement('p'); thanks.className = 'credits-thanks'; thanks.textContent = 'Dziękujemy za waszą wersję miasta.';
  inner.append(ending, thanks);
  el.creditsScroll.replaceChildren(inner);
  inner.classList.toggle('is-rolling', !prefersReducedMotion());
}
function openCredits() {
  const credits = buildCredits(world, engine.state);
  renderCredits(credits);
  el.creditsScreen.hidden = false;
  score.pause(); sfx.pause(); uiSound.stop();
  el.creditsVideo.pause?.();
  const source = media.video(world.film?.creditsVideo || '');
  if (source && el.creditsVideo.dataset.src !== source) { el.creditsVideo.src = source; el.creditsVideo.dataset.src = source; }
  try { el.creditsVideo.play?.(); } catch {}
  el.creditsClose.focus?.();
  syncModalState();
}
function closeCredits() {
  if (el.creditsScreen.hidden) return;
  el.creditsScreen.hidden = true;
  el.creditsVideo.pause?.();
  if (!paused) { score.resume(); sfx.resume(); }
  el.creditsButton.focus?.();
  syncModalState();
}
function endingCatalog() {
  return buildEndingCatalog(world, readCollection());
}
function updateEndingsCount() {
  const summary = collectionSummary(world, readCollection());
  el.endingsCount.textContent = `${summary.found} / ${summary.total}`;
  el.endingsFoot.textContent = summary.complete ? 'wszystkie wersje finału' : `${summary.found} z ${summary.total} wersji finału`;
}
const shortLabel = label => (label.length > 16 ? `${label.slice(0, 15)}…` : label);
function renderRunGraph() {
  const SVG = 'http://www.w3.org/2000/svg';
  const graph = buildRunGraph(world, engine.state);
  for (const node of el.runGraph.querySelectorAll('.graph-edge, .graph-node')) node.remove();
  const byId = new Map(graph.nodes.map(node => [node.id, node]));
  for (const edge of graph.edges) {
    const from = byId.get(edge.from), to = byId.get(edge.to);
    if (!from || !to) continue;
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('class', `graph-edge${edge.taken ? ' is-taken' : ''}`);
    path.setAttribute('data-edge', `${edge.from}->${edge.to}`);
    path.setAttribute('d', `M ${from.x} ${from.y} C ${(from.x + to.x) / 2} ${from.y}, ${(from.x + to.x) / 2} ${to.y}, ${to.x} ${to.y}`);
    el.runGraph.append(path);
  }
  for (const node of graph.nodes) {
    const group = document.createElementNS(SVG, 'g');
    group.setAttribute('class', `graph-node${node.done ? ' is-done' : ''}${node.current ? ' is-current' : ''}${node.locked ? ' is-locked' : ''}`);
    group.setAttribute('data-node', node.id);
    const circle = document.createElementNS(SVG, 'circle');
    circle.setAttribute('cx', node.x); circle.setAttribute('cy', node.y); circle.setAttribute('r', node.current ? 9 : 7);
    const number = document.createElementNS(SVG, 'text');
    number.setAttribute('x', node.x); number.setAttribute('y', node.y - 14); number.textContent = node.number;
    const label = document.createElementNS(SVG, 'text');
    label.setAttribute('x', node.x); label.setAttribute('y', node.y + 24); label.textContent = shortLabel(node.label);
    group.append(circle, number, label);
    el.runGraph.append(group);
  }
  const taken = graph.edges.filter(edge => edge.taken).length;
  el.runGraphLegend.textContent = `Droga na ekranie: ${taken} z ${graph.edges.length} krawędzi · ○ jeszcze przed tobą · pełna linia = przebyta`;
}
function renderEndings() {
  const collection = readCollection();
  const summary = collectionSummary(world, collection);
  const catalog = buildEndingCatalog(world, collection);
  el.endingsSummary.textContent = summary.complete
    ? `Zebrane wszystkie ${summary.total} wersje finału. To archiwum jest pełne.`
    : `Zebrane ${summary.found} z ${summary.total} wersji finału. Każdy przebieg kończy się inaczej — galeria trzyma to, co już się wydarzyło.`;
  renderRunGraph();
  el.endingsList.replaceChildren(...catalog.map(option => {
    const card = document.createElement('article');
    card.className = `ending-card${option.found ? ' is-found' : ''}`;
    card.dataset.ending = option.key;
    card.dataset.found = String(option.found);
    const head = document.createElement('header');
    const title = document.createElement('b'); title.textContent = option.label;
    const tag = document.createElement('small'); tag.textContent = option.found ? option.short : 'przed tobą';
    head.append(title, tag);
    const copy = document.createElement('p');
    copy.className = 'ending-copy';
    copy.textContent = option.found ? option.line : 'Ta wersja finału jeszcze się nie wydarzyła w tym archiwum.';
    const hint = document.createElement('p');
    hint.className = 'ending-hint';
    hint.textContent = option.found
      ? `Znalezione ${new Date(option.at).toLocaleDateString('pl-PL')}`
      : (option.hints.length ? `Wymaga: ${option.hints.join(' · ')}` : 'Dostępne w finale bez dodatkowych warunków.');
    card.append(head, copy, hint);
    return card;
  }));
  updateEndingsCount();
}
function recordFinishedRun() {
  if (endingRecorded || !engine.state.flags?.story_complete) return;
  endingRecorded = true;
  recordEnding(engine.state);
  updateEndingsCount();
}
function downloadText(filename, text) {
  const anchor = document.createElement('a');
  anchor.download = filename;
  let url = '';
  try {
    const blob = new Blob([text], { type: 'application/json' });
    url = URL.createObjectURL(blob);
    anchor.href = url;
  } catch {
    anchor.href = `data:application/json;charset=utf-8,${encodeURIComponent(text)}`;
  }
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  if (url) setTimeout(() => URL.revokeObjectURL?.(url), 1500);
}
function exportRunSave() {
  const text = serializeSave(engine.state);
  downloadText('five-voices-save.json', text);
  el.saveTransferStatus.textContent = `Zapis pobrany · ${Math.max(1, Math.round(text.length / 1024))} KB · wersja ${engine.state.version}`;
}
function importRunSave(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const state = parseSave(String(reader.result || ''));
    if (!state) { el.saveTransferStatus.textContent = 'Ten plik nie jest zapisem FIVE VOICES.'; return; }
    engine.replaceState(state);
    endingRecorded = false;
    closeDrawer();
    begin(true);
    el.saveTransferStatus.textContent = 'Zapis wczytany.';
    announce('Zapis wczytany — opowieść wraca w tym miejscu.');
  };
  reader.onerror = () => { el.saveTransferStatus.textContent = 'Nie udało się odczytać pliku.'; };
  reader.readAsText(file);
}
let trailer = null, trailerIndex = 0, trailerTimer = 0, trailerPaused = false;
function scheduleTrailerBeat() {
  clearTimeout(trailerTimer);
  if (trailerPaused || el.trailerScreen.hidden) return;
  trailerTimer = setTimeout(() => showTrailerBeat(trailerIndex + 1), TRAILER_BEAT_MS);
}
function showTrailerBeat(index) {
  if (!trailer) return;
  if (index >= trailer.beats.length) { showTrailerEnding(); return; }
  trailerIndex = index;
  const beat = trailer.beats[index];
  el.trailerScreen.classList.remove('is-ending');
  el.trailerShot.classList.remove('is-changing');
  el.trailerShot.style.backgroundImage = `url("${mediaURL(beat.image)}")`;
  void el.trailerShot.offsetWidth;
  el.trailerShot.classList.add('is-changing');
  el.trailerKicker.textContent = beat.kicker;
  el.trailerTitle.textContent = beat.title;
  el.trailerText.textContent = beat.text;
  el.trailerMeta.textContent = beat.meta;
  el.trailerFill.style.width = `${Math.round(((index + 1) / trailer.beats.length) * 100)}%`;
  el.trailerPause.hidden = false;
  el.trailerNext.hidden = false;
  el.trailerCredits.hidden = true;
  scheduleTrailerBeat();
}
function showTrailerEnding() {
  clearTimeout(trailerTimer);
  trailerIndex = trailer.beats.length;
  el.trailerScreen.classList.add('is-ending');
  el.trailerKicker.textContent = 'ZAKOŃCZENIE';
  el.trailerTitle.textContent = 'Wasza wersja miasta';
  el.trailerText.textContent = trailer.ending.line;
  el.trailerMeta.textContent = trailer.ending.summary;
  el.trailerFill.style.width = '100%';
  el.trailerPause.hidden = true;
  el.trailerNext.hidden = true;
  el.trailerCredits.hidden = false;
}
function openTrailer() {
  trailer = buildTrailer(world, engine.state);
  if (!trailer.beats.length) { announce('Ten przebieg nie ma jeszcze scen do przypomnienia.'); return; }
  trailerPaused = false;
  el.trailerPause.setAttribute('aria-pressed', 'false');
  el.trailerPause.textContent = 'Pauza';
  el.trailerScreen.hidden = false;
  showTrailerBeat(0);
  el.trailerClose.focus?.();
  syncModalState();
}
function closeTrailer() {
  clearTimeout(trailerTimer);
  if (el.trailerScreen.hidden) return;
  el.trailerScreen.hidden = true;
  el.trailerShot.classList.remove('is-changing');
  syncModalState();
}
// ── Projekcja aktu I ────────────────────────────────────────────────────────────
// The film is a montage that already exists in the repo. It is streamed on demand,
// never precached, and it never touches the save: no scene is consumed, no choice is
// taken, no key is written. The score and the ambience stop while it rolls and come
// back afterwards only if they were on before.
let projectionLoaded = false;
let projectionMix = { music: true, sfx: true };
// Repository-relative paths, resolved from `cinematic/js/`.
// Projekcja (8,7 MB z ludzkim lektorem) i jej poster żyją w repo04 —
// ścieżka względna resolve'owana z cinematic/js lądowała na /05/assets/media/…,
// którego workflow Pages nie kopiuje →404. media.asset skleja z MEDIA_ROOT.
const projectionURL = path => media.asset(path);

function fillProjection() {
  const meta = projectionMeta();
  el.projectionKicker.textContent = meta.kicker;
  el.projectionTitle.textContent = meta.title;
  el.projectionNote.textContent = meta.note;
  el.projectionMeta.textContent = `${meta.badges.join(' · ')} — ${meta.warning}`;
  el.projectionVideo.setAttribute('poster', projectionURL(PROJECTION.poster));
  el.projectionVideo.setAttribute('aria-label', `${meta.title}, ${meta.badges[0]}, ${meta.badges[1]}`);
}

function syncProjectionTime() {
  const video = el.projectionVideo;
  const { clock, total, percent } = describeTime(video.currentTime, video.duration);
  el.projectionClock.textContent = `${clock} / ${total}`;
  el.projectionBar.style.width = `${percent}%`;
  el.projectionPlay.textContent = video.paused ? 'Odtwórz' : 'Pauza';
}

function openProjection() {
  if (!el.projectionScreen.hidden) return;
  fillProjection();
  projectionMix = { music: musicEnabled(), sfx: sfxEnabled() };
  score.pause();
  sfx.pause();
  audioEngine.stop();
  narrationAuto = false;
  el.audioButton?.setAttribute('aria-pressed', 'false');
  el.audioButton?.classList.remove('is-on');
  if (!projectionLoaded) {
    el.projectionVideo.src = projectionURL(PROJECTION.src);
    projectionLoaded = true;
  }
  el.projectionScreen.hidden = false;
  document.body.classList.add('is-projecting');
  el.projectionVideo.play?.()?.catch?.(() => {});
  el.projectionClose.focus?.();
  syncModalState();
  syncProjectionTime();
  announce('Projekcja aktu I. Film niczego nie zapisuje.');
}

function closeProjection() {
  if (el.projectionScreen.hidden) return;
  el.projectionVideo.pause?.();
  el.projectionScreen.hidden = true;
  document.body.classList.remove('is-projecting');
  if (projectionMix.music) score.resume();
  if (projectionMix.sfx) sfx.resume();
  syncModalState();
  el.projectionButton.focus?.();
  announce('Projekcja zamknięta. Wracasz w to samo miejsce opowieści.');
}

function toggleProjectionPlay() {
  const video = el.projectionVideo;
  if (video.paused) video.play?.()?.catch?.(() => {});
  else video.pause?.();
  syncProjectionTime();
}

function toggleTrailerPause() {
  if (el.trailerScreen.hidden) return;
  trailerPaused = !trailerPaused;
  el.trailerPause.setAttribute('aria-pressed', String(trailerPaused));
  el.trailerPause.textContent = trailerPaused ? 'Wznów' : 'Pauza';
  if (trailerPaused) clearTimeout(trailerTimer);
  else if (trailerIndex < trailer.beats.length) scheduleTrailerBeat();
}
function nextTrailerBeat() {
  if (el.trailerScreen.hidden) return;
  clearTimeout(trailerTimer);
  if (trailerIndex >= trailer.beats.length - 1) { showTrailerEnding(); return; }
  showTrailerBeat(trailerIndex + 1);
}
let codexTab = 'people';
let codexQuery = '';
function codexData() {
  return buildCodex(world, engine.state, cityState.places || []);
}
function codexCard(tag, className, children) {
  const card = document.createElement('article');
  card.className = `codex-card${className ? ` ${className}` : ''}`;
  card.dataset.entry = tag;
  card.append(...children);
  return card;
}
function codexLine(text, className = '') {
  const node = document.createElement('p');
  if (className) node.className = className;
  node.textContent = text;
  return node;
}
function codexCaption(text) {
  const node = document.createElement('small');
  node.textContent = text;
  return node;
}
function codexTitle(text) {
  const node = document.createElement('b');
  node.textContent = text;
  return node;
}
function codexLink(href, label) {
  const link = document.createElement('a');
  link.href = href; link.target = '_blank'; link.rel = 'noopener'; link.textContent = label;
  return link;
}
function renderCodexPeople(codex, entries) {
  const nodes = entries.map(person => {
    const parts = [];
    if (person.image) { const img = document.createElement('img'); img.src = mediaURL(person.image); img.alt = ''; parts.push(img); }
    const body = document.createElement('div');
    const trust = person.met ? `zaufanie ${person.trust} · ${person.chapterCount} rozdziałów` : 'głos jeszcze się nie odezwał';
    body.append(codexTitle(person.name), codexCaption(trust));
    if (person.met) body.append(codexLine(person.chapters.join(' · '), 'codex-chapters'));
    parts.push(body);
    return codexCard(person.id, `is-person${person.met ? ' is-met' : ' is-unknown'}`, parts);
  });
  return nodes.length ? nodes : [codexLine('Nikt taki nie występuje w tej opowieści.', 'codex-empty')];
}
function renderCodexPlaces(codex, entries) {
  const nodes = entries.map(place => {
    const parts = [];
    if (place.photo) { const img = document.createElement('img'); img.src = media.asset(place.photo); img.alt = `Archiwum miasta: ${place.anchor?.label || place.name}`; parts.push(img); }
    const body = document.createElement('div');
    const anchor = place.anchor ? `${place.anchor.label} · ${PRECISION_LABEL[place.anchor.precision] || place.anchor.precision}` : 'bez kotwicy w atlasie miasta';
    body.append(codexTitle(place.name), codexCaption(`${place.district || 'Warszawa'} · ${place.visited ? 'odwiedzone' : place.locked ? 'zablokowane' : 'przed tobą'}`));
    body.append(codexLine(place.anchor ? anchor : 'To miejsce nie ma odpowiednika w atlasie miasta.', 'codex-anchor'));
    if (place.anchor) {
      const links = document.createElement('div');
      links.className = 'codex-links';
      links.append(codexLink(cityHref(place.anchor.id), 'Karta w atlasie ↗'), codexLink(galleryHref(place.anchor.id), 'Galeria miasta ↗'));
      const offer = bridgeState.plates?.length ? bridgeOffer(bridgeState.plates, { city: world.atlas?.city || 'warsaw', district: place.districtKey }) : null;
      if (offer) {
        const bridge = document.createElement('button');
        bridge.type = 'button';
        bridge.className = 'codex-bridge';
        bridge.innerHTML = `<span aria-hidden="true">◧</span> ${offer.label}<small>${offer.matchLabel}${offer.matched === 'district' ? ` · ${place.name}` : ''}</small>`;
        bridge.setAttribute('aria-label', `${place.name}: ${offer.label.replace('→', '').trim()} — ${offer.note}`);
        bridge.onclick = () => {
          openDrawer('atlasDrawer');
          selectPlace(place.id);
          loadBridge();
          el.bridgeSection.scrollIntoView?.({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
          announce(`CITY REBORN: ${place.name} — archiwum obok rekonstrukcji (${offer.matchLabel}).`);
        };
        links.append(bridge);
      }
      body.append(links);
    }
    parts.push(body);
    return codexCard(place.id, `is-place${place.visited ? ' is-met' : ' is-unknown'}`, parts);
  });
  return nodes.length ? nodes : [codexLine('Brak miejsc spełniających to kryterium.', 'codex-empty')];
}
function renderCodexClues(codex, entries) {
  const nodes = entries.map(clue => {
    const body = document.createElement('div');
    body.append(codexTitle(clue.found ? clue.title : 'Trop nieodkryty'), codexCaption(clue.found ? 'odkryty' : 'przed tobą'));
    body.append(codexLine(clue.found ? clue.text : 'Zbadaj ślady w scenach, żeby go odsłonić.'));
    return codexCard(clue.id, clue.found ? 'is-met' : 'is-unknown', [body]);
  });
  return nodes.length ? nodes : [codexLine('Brak tropów spełniających to kryterium.', 'codex-empty')];
}
function renderCodexDeductions(codex, entries) {
  const nodes = entries.map(item => {
    const body = document.createElement('div');
    body.append(codexTitle(item.solved ? item.title : 'Dedukcja nieodkryta'), codexCaption(item.solved ? 'połączona' : 'przed tobą'));
    const requires = item.requires.map(requirement => (requirement.found ? requirement.title : '???' )).join(' · ');
    body.append(codexLine(`Wymaga: ${requires}`, 'codex-anchor'));
    return codexCard(item.id, item.solved ? 'is-met' : 'is-unknown', [body]);
  });
  return nodes.length ? nodes : [codexLine('Brak dedukcji spełniających to kryterium.', 'codex-empty')];
}
function renderCodex() {
  const codex = codexData();
  const tabs = codexTabs(codex);
  el.codexTabs.replaceChildren(...tabs.map(tab => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `drawer-tab${codexTab === tab.key ? ' is-active' : ''}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(codexTab === tab.key));
    button.dataset.tab = tab.key;
    button.textContent = `${tab.label} ${tab.count.found} / ${tab.count.total}`;
    button.onclick = () => { codexTab = tab.key; renderCodex(); };
    return button;
  }));
  const entries = searchCodex(codex, codexTab, codexQuery);
  const renderers = { people: renderCodexPeople, places: renderCodexPlaces, clues: renderCodexClues, deductions: renderCodexDeductions };
  el.codexBody.replaceChildren(...(renderers[codexTab] || renderCodexPeople)(codex, entries));
  const total = tabs.map(tab => `${tab.label.toLowerCase()} ${tab.count.found} / ${tab.count.total}`).join(' · ');
  el.codexSummary.textContent = `${total}. Kodeks pokazuje tylko to, co wydarzyło się w tej opowieści.`;
  el.codexFoot.textContent = codexQuery ? `filtr: „${codexQuery}”` : 'bez filtra';
}
// ── Modal etiquette: one layer at a time, focus stays inside, background inert ──
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let modalReturnFocus = null;
function activeModal() {
  if (!el.projectionScreen.hidden) return el.projectionScreen;
  if (!el.trailerScreen.hidden) return el.trailerScreen;
  if (!el.creditsScreen.hidden) return el.creditsScreen;
  if (!el.chapterCard.hidden) return el.chapterCard;
  if (activeDrawer) return $(activeDrawer);
  return null;
}
function syncModalState() {
  const modal = activeModal();
  const regions = document.querySelectorAll('.top-hud, .side-rail, .scene-nav, .scene-caption, #narrative, .inspect-button, #directorBar, #introScreen, #storyScreen');
  for (const region of regions) {
    const inside = Boolean(modal) && (region === modal || region.contains(modal));
    if (modal && !inside) region.setAttribute('inert', '');
    else region.removeAttribute('inert');
  }
  if (modal && !modal.contains(document.activeElement)) {
    // The layer takes focus; the opener is remembered so closing can restore it.
    if (!modalReturnFocus && document.activeElement && document.activeElement !== document.body) modalReturnFocus = document.activeElement;
    (modal.querySelector(FOCUSABLE) || modal).focus?.();
  }
  if (!modal && modalReturnFocus) { modalReturnFocus.focus?.(); modalReturnFocus = null; }
}
function focusableIn(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter(node => !node.hidden && !node.closest('[hidden]'));
}
function trapTab(modal, event) {
  const items = focusableIn(modal);
  if (!items.length) { event.preventDefault(); modal.focus?.(); return; }
  const first = items[0], last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !modal.contains(active)) { event.preventDefault(); last.focus(); }
  } else if (active === last || !modal.contains(active)) {
    event.preventDefault(); first.focus();
  }
}
function setBridgeSplit(value) {
  const split = Math.max(0, Math.min(100, Math.round(value) || 0));
  el.bridgeStage.style.setProperty('--split', `${split}%`);
  el.bridgeSlider.setAttribute('aria-valuetext', `${split}% rekonstrukcji`);
}
function renderBridge() {
  const plate = bridgeState.plate;
  el.bridgeSection.hidden = !plate;
  if (!plate) return;
  const variant = variantOf(plate, bridgeState.variant) || plate.variants[0];
  const place = getAtlasPlaces(world, engine.state).find(item => item.id === bridgeState.placeId);
  const match = MATCH_LABEL[bridgeState.matched] || '';
  const where = bridgeState.matched === 'district' && place ? ` · ${place.name}` : '';
  el.bridgeCopy.textContent = [match ? `${match}${where}` : '', plateCaption(plate)].filter(Boolean).join(' · ');
  el.bridgeBefore.src = media.asset(plate.source);
  el.bridgeBefore.alt = `Zdjęcie archiwalne: ${plate.title}`;
  el.bridgeAfter.src = media.asset(variant.file);
  el.bridgeAfter.alt = `Rekonstrukcja (${variant.label}): ${plate.title}`;
  el.bridgeNote.textContent = [plate.note, BRIDGE_NOTE].filter(Boolean).join(' ');
  // The bridge panel must land on *this plate*, not on the archive front door:
  // the plate dossier is what shows the archival record next to the restoration.
  el.bridgeLink.href = archiveDeepLink(plate);
  el.bridgeModes.replaceChildren(...plate.variants.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bridge-mode';
    button.textContent = ({ historical: 'Historyczna', modern: 'Współczesna', future: 'Przyszłość' })[item.key] || item.label;
    button.setAttribute('aria-pressed', String(item.key === variant.key));
    button.onclick = () => { bridgeState.variant = item.key; renderBridge(); };
    return button;
  }));
  setBridgeSplit(Number(el.bridgeSlider.value) || 58);
}
async function loadBridge() {
  if (bridgeState.loading) return;
  if (bridgeState.plates) { syncBridge(); return; }
  if (typeof fetch !== 'function') { bridgeState.plates = []; return; }
  bridgeState.loading = true;
  try {
    const response = await fetch(BRIDGE_SOURCE, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = normalizeCatalog(await response.json());
    bridgeState.plates = data.plates;
    bridgeState.variant = 'historical';
  } catch {
    bridgeState.plates = [];
    bridgeState.plate = null;
  }
  bridgeState.loading = false;
  syncBridge();
  if (activeDrawer === 'codexDrawer') renderCodex();
}
// The bridge follows the place the player is looking at in the atlas: a plate
// for that district wins, otherwise the city archive, otherwise the general one.
function syncBridge() {
  const place = getAtlasPlaces(world, engine.state).find(item => item.id === bridgeState.placeId)
    || getAtlasPlaces(world, engine.state).find(item => item.active)
    || null;
  const picked = pickPlate(bridgeState.plates || [], { city: world.atlas?.city || 'warsaw', district: place?.districtKey || '' });
  bridgeState.plate = picked.plate;
  bridgeState.matched = picked.matched;
  if (picked.plate && !picked.plate.variants.some(item => item.key === bridgeState.variant)) bridgeState.variant = picked.plate.variants[0].key;
  renderBridge();
}
const audioEngine = new AudioEngine(el.narrationAudio);

// ── Narracja: co czyta tę scenę ─────────────────────────────────────────────────
// The preference decides between a per-scene clip, the mission recording, or silence.
// `reason: 'fallback'` means a scene has no clip yet and the mission audio covers it —
// the settings note says so instead of pretending every line was recorded.
const currentNarration = (mission, scene) => resolveNarration({
  preference: engine.state.preferences?.narration,
  sceneId: scene?.id || '',
  missionAudio: mission?.audio || '',
});
const narrationSource = (file, kind) => (kind === 'scene' ? media.narration(file) : media.audio(file));

// ── Głos postaci ────────────────────────────────────────────────────────────
// The character line is a second source, played after the narrator finishes. It follows the
// same rule as narration: a missing recording means silence and a reason, never a pretend line.
// `pendingDialogue` remembers the resolved URL for the scene, so the speaker button and the
// end-of-narration hand-off cannot drift apart.
let pendingDialogue = '';
function syncDialogueAudio(scene) {
  const line = resolveSceneDialogue(scene, engine.state);
  const spoken = resolveDialogueAudio({
    preference: engine.state.preferences?.narration,
    speaker: line?.speaker,
    sceneId: scene?.id || '',
    variantIndex: line?.variantIndex || 0,
  });
  const url = spoken.kind === 'dialogue' ? media.dialogue(spoken.file) : '';
  if (url !== pendingDialogue) {
    pendingDialogue = url;
    if (el.dialogueAudio) { el.dialogueAudio.pause(); el.dialogueAudio.removeAttribute('src'); }
  }
  if (el.dialoguePlay) {
    el.dialoguePlay.hidden = !pendingDialogue || paused || director.active;
    el.dialoguePlay.setAttribute('aria-pressed', 'false');
    el.dialoguePlay.setAttribute('aria-label', pendingDialogue ? `Usłysz kwestię: ${line?.speaker || ''}` : 'Brak nagrania kwestii');
  }
  return spoken;
}
function playDialogue() {
  if (!pendingDialogue || !el.dialogueAudio) return false;
  if (el.dialogueAudio.src !== pendingDialogue) el.dialogueAudio.src = pendingDialogue;
  el.dialogueAudio.volume = 0.92;
  const started = el.dialogueAudio.play();
  if (started?.catch) started.catch(() => { el.dialoguePlay?.setAttribute('aria-pressed', 'false'); });
  el.dialoguePlay?.setAttribute('aria-pressed', 'true');
  return true;
}
// The narrator hands over to the character when the scene clip ends — but only when the
// player asked for narration, is not paused, and is actually looking at the story.
el.narrationAudio?.addEventListener('ended', () => {
  if (!pendingDialogue || !narrationAuto || paused || el.storyScreen.hidden || director.active) return;
  playDialogue();
});
el.dialogueAudio?.addEventListener('ended', () => el.dialoguePlay?.setAttribute('aria-pressed', 'false'));
const slider = new SliderEngine({ images:[el.sceneImageA,el.sceneImageB], video:el.sceneVideo, sceneCounter:el.sceneCounter, progressFill:el.progressFill, storyProgressLabel:el.storyProgressLabel, sceneCaption:el.sceneCaption, narrative:el.narrative, status: el.mediaNotice }, () => advance());

// ── Offline: the shell in a cache, so the game boots without a network ──────
async function registerOffline(){
  const note=el.offlineNote;
  if(note) note.textContent='Tryb offline niedostępny w kopii 05 — multimedia pozostają hostowane w repozytorium 04.';
  el.offlineNote?.closest('.offline')?.setAttribute('data-state','none');
  return false;
}
function announce(message) { el.toast.textContent = message; el.toast.classList.add('is-visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('is-visible'), 2600); }
function saveChanged(state, ok) { el.saveStatus.textContent = ok ? 'Zapisano automatycznie' : 'Zapis lokalny niedostępny'; el.continueButton.hidden = !ok || state.missionId === 'prologue' && state.sceneIndex === 0 && !state.choices.length; }
engine = new StoryEngine(world, initial, saveChanged);
// A shared link (?mission=&scene=&ending=) is read once at boot. It never
// touches the save until the player presses "Odtwórz tę trasę".
let pendingLink = parseDeepLink(globalThis.location?.search || '', world);
const mediaURL = image => media.image(image);

// Presety 09–13: wszystkie menu na górze — przyciski Narracja/CC/Auto wędrują
// z paska narracji do górnego HUD-u, a zestaw przełączników presetu jest stosowany
// raz, przy wyborze układu (potem użytkownik może je zmieniać swobodnie).
const TOP_MENU_LAYOUTS = new Set(['topMenu', 'topLektor', 'topCC', 'topAuto', 'topAll', 'left', 'dossier']);
const TOGGLE_LABELS = {
  captions: value => `napisy ${value ? 'włączone' : 'wyłączone'}`,
  autoPlay: value => `auto przewijanie ${value ? 'włączone' : 'wyłączone'}`,
  autoSpeed: value => `tempo ${Math.round(value / 1000)} s`,
  narration: value => value === 'ai' ? 'lektor AI' : value === 'mission' ? 'nagranie misji' : 'bez lektora',
};
let microHome = null;

function setTheme() {
  document.documentElement.dataset.layout = engine.state.preferences.layout;
  const textSize = ['s', 'l', 'xl'].includes(engine.state.preferences.textSize) ? engine.state.preferences.textSize : null;
  document.documentElement.classList.toggle('text-s', textSize === 's');
  document.documentElement.classList.toggle('text-l', textSize === 'l');
  document.documentElement.classList.toggle('text-xl', textSize === 'xl');
  document.documentElement.dataset.palette = engine.state.preferences.palette;
  document.documentElement.classList.toggle('reduced-motion', Boolean(engine.state.preferences.reducedMotion));
  const menusTop = TOP_MENU_LAYOUTS.has(engine.state.preferences.layout);
  document.documentElement.classList.toggle('menus-top', menusTop);
  if (el.microControls && el.hudMicro) {
    if (!microHome) microHome = el.microControls.parentElement;
    if (menusTop) {
      if (el.microControls.parentElement !== el.hudMicro) el.hudMicro.append(el.microControls);
    } else if (el.microControls.parentElement !== microHome) {
      microHome.prepend(el.microControls);
    }
  }
  const mainFont = fonts.main[engine.state.preferences.fontMain] || fonts.main.manrope;
  const handFont = fonts.hand[engine.state.preferences.fontHand] || fonts.hand.caveat;
  document.documentElement.style.setProperty('--sans', mainFont.stack);
  document.documentElement.style.setProperty('--hand', handFont.stack);
  if (el.layoutNote) {
    const preset = layouts[engine.state.preferences.layout];
    el.layoutNote.textContent = preset?.toggles
      ? `Ten układ ustawia: ${Object.entries(preset.toggles).map(([key, value]) => TOGGLE_LABELS[key]?.(value) ?? `${key}: ${value}`).join(', ')}. Przyciski Narracja/CC/Auto są wtedy na górze, przy menu.`
      : 'Układy 01–08 zmieniają tylko układ tekstu na scenie — bez zmian przełączników.';
  }
  el.captionsButton.setAttribute('aria-pressed', String(engine.state.preferences.captions));
  el.autoButton.setAttribute('aria-pressed', String(engine.state.preferences.autoPlay));
  el.motionToggle.checked = Boolean(engine.state.preferences.reducedMotion);
  el.storyScreen.classList.toggle('is-cinema', cinemaEnabled());
  el.cinemaToggle.checked = cinemaEnabled();
  el.sfxToggle.checked = sfxEnabled();
  uiSound.setEnabled(sfxEnabled());
  if (el.narrationSelect) {
    const sceneIds = Object.values(world.missions).flatMap(mission => mission.scenes.map(scene => scene.id));
    const coverage = narrationCoverage(sceneIds);
    const chosen = normalisePreference(engine.state.preferences?.narration);
    el.narrationSelect.replaceChildren(...NARRATION_PREFERENCES.map(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = NARRATION_LABEL[value];
      option.selected = value === chosen;
      return option;
    }));
    el.narrationSelect.value = chosen;
    if (el.narrationNote) {
      el.narrationNote.textContent = `${NARRATION_HINT[chosen]} Wgrane klipy: ${coverage.covered.length} z ${coverage.total} scen.`;
    }
  }
  el.musicToggle.checked = musicEnabled();
  el.autoSetting.checked = Boolean(engine.state.preferences.autoPlay);
  el.autoSpeed.value = String(engine.state.preferences.autoSpeed);
  el.captionText.closest('.scene-caption').hidden = !engine.state.preferences.captions;
  el.storyText.hidden = !engine.state.preferences.captions;
}
function renderMissionDrawer() {
  const mission = getMission(world, engine.state); if (!mission) return;
  el.missionDescription.textContent = mission.description;
  el.missionLocation.textContent = mission.location;
  el.missionCast.replaceChildren(...mission.cast.map(id => { const person=world.characters[id], chip=document.createElement('span'), image=document.createElement('img'), name=document.createElement('span'); chip.className='cast-chip'; image.src=mediaURL(person.image); image.alt=''; image.loading='lazy'; name.textContent=person.name||id; chip.append(image,name); return chip; }));
  el.objectiveList.replaceChildren(...objectiveProgress(mission, engine.state).map(objective => {
    const li = document.createElement('li'); li.className = objective.done ? 'is-done' : ''; li.innerHTML = `<span class="objective-mark" aria-hidden="true">${objective.done ? '✓' : '·'}</span><span>${objective.text}${objective.optional ? '<small>opcjonalne</small>' : ''}</span>`; return li;
  }));
  el.clueList.replaceChildren(...(engine.state.clues.length ? engine.state.clues.map(text => { const span = document.createElement('span'); span.className='data-pill'; span.textContent=text; return span; }) : [emptyLabel('Brak odkrytych wskazówek')]));
  el.inventoryList.replaceChildren(...(engine.state.inventory.length ? engine.state.inventory.map(text => { const span = document.createElement('span'); span.className='data-pill item-pill'; span.textContent=text; return span; }) : [emptyLabel('Ekwipunek jest pusty')]));
  el.relationshipList.replaceChildren(...Object.entries(engine.state.relationships).filter(([,value])=>value!==0).map(([id,value]) => { const tier=relationshipTier(value),row=document.createElement('div'); row.className='relationship-row'; row.innerHTML=`<span>${world.characters[id]?.name || id}</span><span class="relationship-meter" aria-label="${tier.label}: ${value>0?'+':''}${value}">${'◆'.repeat(Math.min(Math.abs(value),4))}<small>${tier.label} · ${value>0?'+':''}${value}</small></span>`; return row; }));
  el.missionMap.replaceChildren(...world.missionOrder.map((id,index) => {
    const item=world.missions[id], status=getMissionStatus(id,world,engine.state), button=document.createElement('button'); button.type='button'; button.className=`map-mission ${status}${id===engine.state.missionId?' current':''}`; button.disabled=!isMissionUnlocked(id,world,engine.state); button.innerHTML=`<span class="map-node" aria-hidden="true">${status==='completed'?'✓':String(index+1).padStart(2,'0')}</span><span class="map-place"><b>${item.title}</b><small>${item.location}</small></span><span class="sr-only">${status==='completed'?'ukończona':status==='locked'?'zablokowana':id===engine.state.missionId?'aktualna':'dostępna'}</span><b class="map-state" aria-hidden="true">${status==='locked'?'⌑':id===engine.state.missionId?'●':'↗'}</b>`; button.onclick=()=>{ if(engine.jumpToMission(id)){closeDrawer();render();announce(`Wznowiono: ${item.title}`);} }; return button;
  }));
  renderEvidenceBoard();
}
function renderEvidenceBoard() {
  const found=getFoundEvidence(world,engine.state); el.evidenceCount.textContent=String(found.length);
  el.boardClues.replaceChildren(...(found.length?found.map(item=>{
    const button=document.createElement('button'); button.type='button'; button.className=`evidence-card${selectedEvidence.includes(item.flag)?' is-selected':''}`; button.setAttribute('aria-pressed',String(selectedEvidence.includes(item.flag)));
    button.innerHTML=`<span class="evidence-symbol">${selectedEvidence.includes(item.flag)?'✓':'+'}</span><span><b>${item.title}</b><small>${item.text}</small></span>`;
    button.onclick=()=>{if(selectedEvidence.includes(item.flag))selectedEvidence=selectedEvidence.filter(flag=>flag!==item.flag);else selectedEvidence=[...selectedEvidence.slice(-1),item.flag];uiSound.setEnabled(sfxEnabled());uiSound.play('paper');renderEvidenceBoard();};return button;
  }):[emptyLabel('Najpierw zbadaj ślady w scenach. Odkryte wskazówki pojawią się tutaj.')]));
  const selected=selectedEvidence.map(flag=>world.evidence.find(item=>item.flag===flag)).filter(Boolean);
  el.boardConnection.hidden=selected.length!==2;
  el.connectionFirst.textContent=selected[0]?.title||'';el.connectionSecond.textContent=selected[1]?.title||'';
  el.boardInstruction.textContent=selected.length===0?'Wybierz pierwszą wskazówkę.':selected.length===1?'Wybierz drugą wskazówkę do połączenia.':'Sprawdź, jaki wniosek wynika z tych dwóch śladów.';
  el.deductionOptions.replaceChildren(...world.deductions.map(deduction=>{
    const done=Boolean(engine.state.flags[deduction.flag]),valid=canDeduce(deduction,selectedEvidence,engine.state),button=document.createElement('button');button.type='button';button.className=`deduction-option${done?' is-solved':''}`;button.disabled=done||!valid;
    const missing=deduction.requires.map(flag=>world.evidence.find(item=>item.flag===flag)?.title||flag).join(' + ');
    button.innerHTML=`<span class="deduction-mark">${done?'✓':'↗'}</span><span><b>${deduction.title}</b><small>${done?'Połączono · wiedza zapisana w dzienniku':valid?deduction.clue:`Połącz: ${missing}`}</small></span>`;
    button.onclick=()=>{if(!engine.deduce(deduction.id,selectedEvidence))return;selectedEvidence=[];uiSound.setEnabled(sfxEnabled());uiSound.play('pencil');el.deductionFeedback.textContent=deduction.response;render();};return button;
  }));
}
function choiceLockReason(choice) {
  for(const requirement of choice.requires||[]) {
    if(requirement.flag && (requirement.equals===undefined?!engine.state.flags[requirement.flag]:engine.state.flags[requirement.flag]!==requirement.equals)) {
      return requirement.flag==='deduction_timing'?'Połącz dzwonek z zegarem na tablicy dowodów.':'Wykonaj wymagany cel poboczny.';
    }
    if(requirement.relationship && !meetsRelationship(engine.state,{character:requirement.relationship,min:requirement.min,max:requirement.max,equals:requirement.equals})) {
      return `Zdobądź zaufanie: ${world.characters[requirement.relationship]?.name||requirement.relationship} (${requirement.min||0}+).`;
    }
    if(requirement.item&&!engine.state.inventory.includes(requirement.item))return `Zdobądź przedmiot: ${requirement.item}.`;
  }
  return 'Najpierw spełnij warunki zadania pobocznego.';
}
function renderSituation(situation) {
  if (!situation) return;
  el.sitPlaceValue.textContent = situation.placeLabel || '—';
  el.sitPlace.setAttribute('aria-label', `Miejsce akcji: ${situation.placeLabel}. Otwórz atlas miasta.`);
  el.sitTimeValue.textContent = situation.time || '—';
  el.sitTime.setAttribute('aria-label', `Godzina w scenie: ${situation.time || 'nieznana'}. Otwórz atlas miasta.`);
  el.sitPhaseIcon.textContent = situation.phase.icon;
  el.sitPhaseValue.textContent = situation.phase.label;
  el.sitPhase.title = `Pora dnia: ${situation.phase.label}`;
  el.sitTensionBars.replaceChildren(...[1, 2, 3, 4, 5].map(level => {
    const bar = document.createElement('i');
    bar.classList.toggle('is-on', level <= situation.tension.level);
    return bar;
  }));
  el.sitTensionValue.textContent = situation.tension.label;
  el.sitTension.title = `Napięcie: ${situation.tension.label} (${situation.tension.level}/5)`;
  el.sitTension.setAttribute('aria-label', `Napięcie: ${situation.tension.label}, ${situation.tension.level} z 5. Otwórz dziennik misji.`);
  el.sitEvidenceValue.textContent = `${situation.evidence.found}/${situation.evidence.total}`;
  el.sitEvidence.setAttribute('aria-label', `Dowody: ${situation.evidence.found} z ${situation.evidence.total}. Otwórz tablicę dowodów.`);
  el.sitObjectivesValue.textContent = `${situation.objectives.done}/${situation.objectives.total}`;
  el.sitObjectives.setAttribute('aria-label', `Cele misji: ${situation.objectives.done} z ${situation.objectives.total}. Otwórz dziennik misji.`);
  el.sitEvidence.classList.toggle('is-hot', situation.evidence.found > 0);
  el.sitObjectives.classList.toggle('is-hot', situation.objectives.done >= situation.objectives.total && situation.objectives.total > 0);
  el.situationStrip.dataset.phase = situation.phase.id;
  el.situationStrip.dataset.tension = String(situation.tension.level);
}
function showFrame(frame) {
  if (!frame) { el.atlasFrame.hidden = true; return; }
  el.atlasFrame.hidden = false;
  el.atlasFrameImage.src = mediaURL(frame.image);
  el.atlasFrameImage.alt = `${frame.title} — kadr z misji ${frame.missionTitle || ''}`.trim();
  el.atlasFrameMeta.textContent = `${frame.meta || ''}`;
  el.atlasFrameTitle.textContent = frame.title;
  el.atlasFrameText.textContent = frame.text || '';
  const anchor = cityAnchor(frame.mapPlace);
  el.atlasFrameCity.hidden = !anchor;
  el.atlasFrameCity.innerHTML = anchor;
  // A storyboard frame is not a place, so it never borrows a place photograph.
  if (!frame.mapPlace) el.atlasCityShot.hidden = true;
}
function selectPlace(id) {
  const places = getAtlasPlaces(world, engine.state);
  const place = places.find(item => item.id === id);
  if (!place) return;
  atlasSelected = id;
  bridgeState.placeId = place.id;
  const mission = world.missions[place.missionId];
  const sceneIndex = mission.scenes.findIndex(scene => scene.id === place.sceneId);
  const scene = mission.scenes[sceneIndex];
  const state = place.locked ? 'zablokowane' : place.visited ? 'odwiedzone' : 'jeszcze przed tobą';
  showFrame({ mapPlace: place, title: scene?.title || place.sub, text: place.locked ? 'To miejsce otworzy się po wybraniu tropu, który do niego prowadzi.' : (scene?.text || place.note), image: place.locked ? '' : place.image, missionTitle: mission.title, meta: `MIEJSCE ${String(places.indexOf(place) + 1).padStart(2, '0')} · ${place.name.toLocaleUpperCase('pl')} · ${state.toLocaleUpperCase('pl')}` });
  if (bridgeState.plates) syncBridge();
  renderCityShot(place);
  loadCity();
}
function renderAtlas() {
  const mission = getMission(world, engine.state), scene = getScene(world, engine.state);
  const places = getAtlasPlaces(world, engine.state);
  const situation = getSituation(world, engine.state, mission, scene);
  const current = places.find(place => place.active) || places[0];
  const SVG = 'http://www.w3.org/2000/svg';
  el.atlasPins.replaceChildren(...places.map(place => {
    const pin = document.createElementNS(SVG, 'g');
    pin.setAttribute('class', `atlas-pin${place.active ? ' is-active' : ''}${place.visited ? ' is-visited' : ''}${place.locked ? ' is-locked' : ''}`);
    pin.setAttribute('tabindex', '0');
    pin.setAttribute('role', 'button');
    pin.setAttribute('aria-label', `${place.name} — ${place.sub}${place.locked ? ', zablokowane' : place.visited ? ', odwiedzone' : ''}`);
    const dot = document.createElementNS(SVG, 'circle');
    dot.setAttribute('cx', place.x); dot.setAttribute('cy', place.y); dot.setAttribute('r', place.active ? 9 : 6.5);
    const label = document.createElementNS(SVG, 'text');
    label.setAttribute('x', place.x); label.setAttribute('y', place.y + (place.active ? 24 : 19)); label.setAttribute('text-anchor', 'middle');
    label.textContent = place.name;
    pin.append(dot, label);
    const activate = () => selectPlace(place.id);
    pin.onclick = activate;
    pin.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); } };
    return pin;
  }));
  el.atlasNow.innerHTML = `<small>Teraz na ekranie</small><b>${situation.placeLabel}</b><p>${current?.note || mission.description}</p>${cityAnchor(current) ? `<p class="atlas-real">${cityAnchor(current)}</p>` : ''}`;
  el.atlasPlaces.replaceChildren(...places.map(place => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `atlas-place${place.active ? ' is-current' : ''}${place.visited ? ' is-visited' : ''}${place.locked ? ' is-locked' : ''}`;
    // data-place lets a deep link (?place=<id>) find and highlight its row, and
    // gives the atlas list a stable hook for tests and assistive tech.
    button.dataset.place = place.id;
    // The selected row must say so: a deep link has to show which place it
    // landed on, and a screen reader has to hear it.
    button.setAttribute('aria-current', place.id === atlasSelected ? 'true' : 'false');
    if (place.locked) button.title = 'Miejsce otworzy się po wybraniu tropu, który do niego prowadzi.';
    button.innerHTML = `<span class="atlas-place-dot" aria-hidden="true">${place.active ? '⌖' : place.visited ? '✓' : '○'}</span><span class="atlas-place-copy"><b>${place.name}</b><small>${place.sub}${place.locked ? ' · zablokowane' : place.visited ? ' · odwiedzone' : ''}</small></span>`;
    button.onclick = () => selectPlace(place.id);
    return button;
  }));
  const frames = getStoryboard(mission, engine.state);
  el.storyboard.replaceChildren(...frames.map(frame => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `board-frame${frame.active ? ' is-active' : ''}${!frame.visited ? ' is-ahead' : ''}`;
    button.style.backgroundImage = `url("${mediaURL(frame.image)}")`;
    button.disabled = !frame.visited;
    button.setAttribute('aria-label', `Kadr ${String(frame.number).padStart(2, '0')}: ${frame.title}${frame.active ? ', na ekranie' : frame.visited ? ', zapamiętany' : ', jeszcze przed tobą'}`);
    button.innerHTML = `<span aria-hidden="true">${String(frame.number).padStart(2, '0')}</span>${frame.hasVideo ? '<b aria-hidden="true">▶</b>' : ''}`;
    button.onclick = () => showFrame({ ...frame, missionTitle: mission.title, meta: `MISJA ${mission.number} · KADR ${String(frame.number).padStart(2, '0')}${frame.location ? ` · ${frame.location}` : ''}` });
    return button;
  }));
  const target = atlasSelected && places.some(place => place.id === atlasSelected) ? atlasSelected : current?.id;
  if (target) selectPlace(target);
  loadBridge();
  loadCity();
}
function emptyLabel(text) { const node=document.createElement('span'); node.className='empty-label'; node.textContent=text; return node; }
function render() {
  if (!el.storyScreen.hidden) {
    const mission=getMission(world,engine.state), scene=getScene(world,engine.state); if (!mission || !scene) return;
    el.missionLabel.textContent=`MISJA ${mission.number} · ${mission.title.toLocaleUpperCase('pl')}`;
    el.chapterNumber.textContent=mission.number;
    el.chapterName.textContent=mission.chapter;
    el.sceneLocation.textContent=scene.location || mission.location;
    el.sceneTitle.textContent=scene.title;
  renderSceneArchive(scene);
    el.captionKicker.textContent=scene.kicker || mission.chapter;
    const conditional=resolveConditionalText(scene.conditionText,engine.state);
    el.captionText.textContent=scene.caption || '';
    const storyText=conditional || scene.text;
    el.storyText.classList.toggle('has-text',Boolean(conditional));
    presentDialogue(scene,{dialogue:el.dialogue,dialogueSpeaker:el.dialogueSpeaker,dialogueText:el.dialogueText},engine.state);
    syncDialogueAudio(scene);
    el.choiceList.replaceChildren();
    const choices=scene.choices || [];
    for(const choice of choices){
      const button=document.createElement('button'); button.type='button'; button.className='choice-button';
      const allowed=canChoose(choice,engine.state,world);
      // In director mode the decisions are shown, never taken: the preview has
      // no right to write flags the player did not earn.
      button.disabled=director.active||!allowed;
      const lockText=director.active?'Podgląd — decyzja nie zostanie zapisana':(allowed?'':choiceLockReason(choice));
      button.innerHTML=`<span class="choice-index">${String(choices.indexOf(choice)+1).padStart(2,'0')}</span><span>${choice.label}${lockText?`<small class="choice-requirement">${lockText}</small>`:''}</span><b aria-hidden="true">${button.disabled?'⌑':'↗'}</b>`; button.onclick=()=>selectChoice(choice); el.choiceList.append(button);
    }
    const finished=Boolean(engine.state.flags.story_complete)&&!director.active;
    el.choiceList.hidden=!choices.length || finished;
    el.endingActions.hidden=!finished;
    if(finished) {recordFinishedRun(); if(!engine.state.flags.run_preview) globalThis.history?.replaceState(null,'',runLink());}
    if(finished){
      const finalChoice=engine.state.flags.final_choice;
      const route=routeLine(engine.state.flags);
      const routePhrase=engine.state.flags.route==='archive'?'drogę przez archiwum':engine.state.flags.route==='depot'?'drogę przez zajezdnię':'drogę wspólną';
      const ending=endingLine(finalChoice);
      const bonds=Object.entries(engine.state.relationships).filter(([,value])=>value>=2).map(([id])=>world.characters[id]?.name).filter(Boolean);
      const bondNote=bonds.length?` Silne zaufanie: ${bonds.join(' i ')}.`:'';
      el.endingSummary.textContent=`Wybraliście ${routePhrase}, a szyfr rozwiązaliście ${engine.state.flags.cipher_solved?'rytmem 3–2–4':'własną drogą'}. ${ending}${bondNote} Zapis historii jest gotowy do ponownego rozegrania.`;
      const completed=world.missionOrder.filter(id=>engine.state.completedMissions.includes(id)).length;
      const optionalDone=world.missionOrder.flatMap(id=>objectiveProgress(world.missions[id],engine.state)).filter(objective=>objective.optional&&objective.done).length;
      const details=[['TRASA',route],['MISJE',`${completed} / ${world.missionOrder.length}`],['CELE POB.,',String(optionalDone)],['ZAUFANIE',bonds.join(' · ')||'Każda relacja ma swoją historię']];
      el.endingDetails.replaceChildren(...details.map(([label,value])=>{const item=document.createElement('div');item.className='ending-detail';const caption=document.createElement('small');caption.textContent=label;const text=document.createElement('b');text.textContent=value;item.append(caption,text);return item;}));
    }
    const canAdvance=Boolean(scene.next) && !choices.length && !finished;
    el.continueButtonStory.hidden=!canAdvance||director.active;
    el.continueLabel.textContent=scene.next && mission.scenes.findIndex(s=>s.id===scene.next) < engine.state.sceneIndex ? 'Wróć' : 'Dalej';
    el.inspectButton.hidden=director.active || !scene.inspect || Boolean(engine.state.flags[scene.inspect?.flag]);
    el.previousButton.hidden=director.active;
    el.nextButton.hidden=director.active||!canAdvance;
    el.previousButton.disabled=!engine.state.history.length;
    el.narrative.setAttribute('aria-label',`${mission.title}: ${scene.title}`);
    slider.setScene(scene,engine.state,mission);
    syncChapterCard(mission);
    if(activeDrawer==='missionDrawer') renderMissionDrawer();
    const narration = currentNarration(mission, scene);
    const audioPath = narration.file;
    if(audioEngine.currentPath && audioEngine.currentPath!==audioPath) audioEngine.stop();
    if(narrationAuto&&!paused&&audioPath) audioEngine.play(audioPath, narrationSource(audioPath, narration.kind)).then(enabled=>{el.audioButton.setAttribute('aria-pressed',String(enabled));el.audioButton.classList.toggle('is-on',enabled);score.duck(enabled);});
    el.audioButton.setAttribute('aria-pressed',String(audioEngine.enabled));
    el.audioButton.classList.toggle('is-on',audioEngine.enabled);
    const situation=getSituation(world,engine.state,mission,scene);
    renderSituation(situation);
    applySoundscape(mission,scene,situation);
    applyScore(situation);
    if(activeDrawer==='atlasDrawer') renderAtlas();
    slider.setAuto(false);
    const renderToken=++renderSeq;
    revealLine.play(el.dialogueText,el.dialogueText.textContent,{maxMs:900});
    revealStory.play(el.storyText,storyText).then(()=>{
      if(renderToken!==renderSeq||paused) return;
      if(engine.state.preferences.autoPlay&&!choices.length&&!finished) slider.setAuto(true,Number(engine.state.preferences.autoSpeed));
    });
  }
  setTheme();
}
function shareBase(){const url=globalThis.location||{};return `${url.origin||''}${url.pathname||''}`;}
function runLink(state=engine.state){
  const params=new URLSearchParams();
  params.set('mission',state.missionId);
  const scene=getScene(world,state); if(scene?.id) params.set('scene',scene.id);
  const ending=state.flags?.final_choice||state.flags?.ending;
  if(ending) params.set('ending',ending);
  return `${shareBase()}?${params}`;
}
function showSharedLink(link){
  if(!link) return false;
  const mission=world.missions[link.missionId]; if(!mission) return false;
  const ending=link.ending?finalChoiceLabel(link.ending):'';
  el.introLinkText.replaceChildren();
  const lead=document.createElement('b');
  lead.textContent=ending?`Zakończenie: ${ending}`:`Misja ${mission.number}: ${mission.title}`;
  const copy=document.createTextNode(ending?`Ktoś zakończył opowieść tą decyzją w misji „${mission.title}”. Odtworzenie wczyta historię tej trasy, więc finał będzie grywalny od pierwszej sceny.`:`Link prowadzi w środek opowieści („${mission.title}”). Odtworzenie wczyta tylko tyle historii, ile trzeba, żeby scena miała sens.`);
  const note=document.createElement('small');
  note.textContent=`${link.missionId}${link.sceneId?' · '+link.sceneId:''}${link.ending?' · '+link.ending:''}`;
  el.introLinkText.append(lead,document.createElement('br'),copy,note);
  el.introLink.hidden=false;
  el.introScreen.classList.add('has-link');
  return true;
}
function begin(continueRun=false, link=null) {
  if(director.active) exitPreview(true);
  loadCity();
  shownChapters.clear();
  endingRecorded = false;
  if(!continueRun){engine.restart();engine.start();}
  if(link){engine.replaceState(seedDeepLinkState(engine.state,link,world));pendingLink=null;}
  el.introLink.hidden=true;
  el.introScreen.classList.remove('has-link');
  narrationAuto=true;
  if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{});
  el.introScreen.hidden=true; el.storyScreen.hidden=false; paused=false; render();
  // Wet footsteps: the player just stepped into the night.
  uiSound.setEnabled(sfxEnabled());
  uiSound.play('steps');
}
function advance() {
  if(paused) return;
  if(revealStory.isTyping){revealStory.finish();return;}
  if(engine.advance()){render();return;}
  const scene=getScene(world,engine.state);
  if(scene?.choices?.length) announce('Wybierz, jak potoczy się dalsza historia.');
}
function selectChoice(choice) {
  if(director.active||isPreviewing(engine.state)){announce('W podglądzie wybory są nieaktywne. Wyjdź z trybu reżysera, aby zagrać tę scenę.');return;}
  slider.stopAuto(); engine.choose(choice); render();
  // The finale speaks by `final_choice` — `flags.ending` is the cipher flag
  // (`open`/`detour`) and can never name the ending the player just picked.
  if(engine.state.flags.story_complete){
    const finalChoice=engine.state.flags.final_choice;
    const finalWord=finalChoice==='shared'?'Mapa trafiła do mieszkańców.'
      :finalChoice==='hidden'?'Mapa pozostaje tajemnicą.'
      :finalChoice==='archive-record'?'Rejestr Haliny został ujawniony.'
      :finalChoice==='workshop-ledger'?'Księga dziadka trafiła do mieszkańców.'
      :'Finał opowieści został wybrany.';
    announce(`${finalWord} Twoja historia jest zapisana.`);
  }
  else announce(`Decyzja zapisana: ${choice.label}`);
}
function inspect() {
  const clue=engine.inspect(); if(!clue) return;
  render();
  el.clueNoticeText.textContent=`ŚLAD ODKRYTY · ${clue.clue}${clue.item?` · EKWIPUNEK: ${clue.item}`:''}`;
  const place=getAtlasPlaces(world,engine.state).find(item=>item.active);
  const photo=photoFor(place,cityState.places);
  el.cluePhoto.hidden=!photo;
  if(photo){
    el.cluePhotoImage.src=media.asset(photo.image);
    el.cluePhotoImage.alt=`Archiwum miasta: ${photo.name}`;
    el.cluePhotoCaption.textContent=`Zdjęcie archiwum miasta · ${photo.name}`;
  }
  el.clueNotice.hidden=false;
  setTimeout(()=>{el.clueNotice.hidden=true;},photo?6200:4200);
  if(!cityState.places) loadCity();
  announce('Wskazówka dodana do dziennika.');
}
const drawerBackdrop = id => (id === 'endingsDrawer' ? el.endingsBackdrop : el.drawerBackdrop);
function openDrawer(id) {
  closeDrawer(); activeDrawer=id; uiSound.setEnabled(sfxEnabled()); uiSound.play('drawer'); const drawer=$(id); drawer.hidden=false; drawerBackdrop(id).hidden=false; document.body.classList.add('drawer-open'); if(id==='missionDrawer')renderMissionDrawer(); else if(id==='atlasDrawer')renderAtlas(); else if(id==='endingsDrawer')renderEndings(); else if(id==='codexDrawer')renderCodex(); else if(id==='directorDrawer')renderDirector(); else if(id==='editionDrawer')renderEditionDrawer(); drawer.querySelector('.close-button')?.focus();
  syncModalState();
}
function closeDrawer() { if(!activeDrawer)return; if(activeDrawer==='editionDrawer'&&editor.dirty){applyEdition(world,edition);render();announce('Podgląd porzucony — niezapisane zmiany zostały odrzucone.');} $(activeDrawer).hidden=true; activeDrawer=null; el.drawerBackdrop.hidden=true; el.endingsBackdrop.hidden=true; document.body.classList.remove('drawer-open'); syncModalState(); }
// ── Case dossier: the run as a printable document ──────────────────────────
function printSection(title, body, className = ''){
  const section=document.createElement('section'); section.className=`print-section ${className}`.trim();
  if(title){const heading=document.createElement('h2'); heading.textContent=title; section.append(heading);}
  section.append(body);
  return section;
}
function printList(items, render){
  const list=document.createElement('ul'); list.className='print-list';
  for(const item of items){const row=document.createElement('li'); row.append(render(item)); list.append(row);}
  return list;
}
function renderPrintSheet(){
  const dossier=buildDossier(world,engine.state);
  const sheet=el.printSheet;
  const header=document.createElement('header'); header.className='print-head';
  const brand=document.createElement('p'); brand.className='print-eyebrow'; brand.textContent=`${dossier.brand} · ${dossier.season} · ${dossier.subtitle}`;
  const title=document.createElement('h1'); title.textContent=dossier.work;
  const meta=document.createElement('p'); meta.className='print-meta';
  meta.textContent=`Dziennik sprawy · ${dossier.dateLabel} · ${dossier.statusLabel} · ${runLink()}`;
  header.append(brand,title,meta);

  const endingText=document.createElement('p'); endingText.className='print-ending';
  const endingLabel=document.createElement('b'); endingLabel.textContent=dossier.ending.reached?dossier.ending.label:'zakończenie jeszcze nie wybrane';
  endingText.append(endingLabel);
  if(dossier.ending.reached){const line=document.createElement('span'); line.textContent=dossier.ending.line; endingText.append(line);}

  const stats=document.createElement('dl'); stats.className='print-stats';
  for(const [label,value] of dossier.run){
    const term=document.createElement('dt'); term.textContent=label;
    const detail=document.createElement('dd'); detail.textContent=value;
    stats.append(term,detail);
  }

  const routeList=printList(dossier.route,mission=>{
    const row=document.createElement('span'); row.className='print-route';
    const mark=document.createElement('i'); mark.textContent=mission.status==='completed'?'✓':mission.status==='available'?'○':'·';
    const name=document.createElement('b'); name.textContent=`MISJA ${mission.number} · ${mission.title}`;
    const note=document.createElement('small'); note.textContent=`${mission.chapter} · ${mission.location} · ${mission.statusLabel}`;
    row.append(mark,name,note);
    return row;
  });

  const decisions=dossier.decisions.length
    ? printList(dossier.decisions,decision=>{
        const row=document.createElement('span'); row.className='print-decision';
        const name=document.createElement('b'); name.textContent=`${decision.index}. ${decision.label}`;
        const note=document.createElement('small'); note.textContent=`${decision.mission} · ${decision.scene}`;
        row.append(name,note); return row;
      })
    : Object.assign(document.createElement('p'),{className:'print-empty',textContent:'Żadna decyzja nie została jeszcze podjęta.'});

  const clues=dossier.evidence.length
    ? printList(dossier.evidence,clue=>{
        const row=document.createElement('span'); row.className='print-clue';
        const name=document.createElement('b'); name.textContent=clue.title;
        const note=document.createElement('small'); note.textContent=clue.text;
        row.append(name,note); return row;
      })
    : Object.assign(document.createElement('p'),{className:'print-empty',textContent:'Żaden trop nie został jeszcze znaleziony.'});

  const deductions=dossier.deductions.length
    ? printList(dossier.deductions,item=>{
        const row=document.createElement('span'); row.className='print-clue';
        const name=document.createElement('b'); name.textContent=item.title;
        const note=document.createElement('small'); note.textContent=item.clue;
        row.append(name,note); return row;
      })
    : Object.assign(document.createElement('p'),{className:'print-empty',textContent:'Żadna dedukcja nie została jeszcze domknięta.'});

  const voices=printList(dossier.voices,voice=>{
    const row=document.createElement('span'); row.className='print-voice';
    const name=document.createElement('b'); name.textContent=voice.name;
    const note=document.createElement('small'); note.textContent=`${voice.role?voice.role+' · ':''}${voice.tier} · ${voice.value>0?'+':''}${voice.value}`;
    row.append(name,note); return row;
  });

  const sources=printList(dossier.sources,source=>{
    const row=document.createElement('span'); row.className='print-source';
    const name=document.createElement('b'); name.textContent=source.label;
    const note=document.createElement('small'); note.textContent=source.value;
    row.append(name,note); return row;
  });

  const footer=document.createElement('footer'); footer.className='print-foot';
  footer.textContent=`Wygenerowano lokalnie z zapisu gry · ${dossier.dateLabel} · bez serwera i bez konta.`;
  const inventory=dossier.inventory.length
    ? Object.assign(document.createElement('p'),{className:'print-inventory',textContent:dossier.inventory.join(' · ')})
    : null;
  const cards=[header,printSection('Zakończenie',endingText),printSection('Przebieg',stats)];
  if(inventory) cards.push(printSection('Ekwipunek',inventory));
  const clueLead=Object.assign(document.createElement('p'),{className:'print-lead',textContent:`Dowody w aktach: ${dossier.evidence.length} · wskazówki zapisane w scenach: ${(engine.state.clues||[]).length}`});
  const cluesBody=document.createElement('div'); cluesBody.append(clueLead,clues);
  cards.push(
    printSection('Droga',routeList),
    printSection('Decyzje',decisions),
    printSection('Tropy',cluesBody),
    printSection('Dedukcje',deductions),
    printSection('Głosy',voices),
    printSection('Źródła',sources),
    footer,
  );
  // The ending card travels with the dossier when the browser can draw it.
  if(dossier.ending.reached){
    const canvas=document.createElement('canvas');
    if(renderEndingCard(canvas,buildEndingCard(world,engine.state,{baseUrl:shareBase()}))&&typeof canvas.toDataURL==='function'){
      try{
        const figure=document.createElement('figure'); figure.className='print-card';
        const image=document.createElement('img'); image.src=canvas.toDataURL('image/png'); image.alt='Karta zakończenia tego przebiegu';
        figure.append(image); cards.splice(2,0,figure);
      }catch{}
    }
  }
  sheet.replaceChildren(...cards);
  return dossier;
}
function printDossier(){
  const dossier=renderPrintSheet();
  const previousTitle=document.title;
  document.title=`FIVE VOICES — dziennik sprawy — ${dossier.ending.reached?dossier.ending.label:'przebieg w trakcie'}`;
  try{ window.print?.(); }catch{}
  setTimeout(()=>{document.title=previousTitle;},2000);
  announce('Dziennik gotowy — w oknie druku wybierz „Zapisz jako PDF”.');
}

// ── Director mode: preview any scene, record nothing ───────────────────────
function syncDirectorBar(){
  const info=director.active?describePreview(world,director.target):null;
  el.directorBar.hidden=!info;
  if(!info) return;
  el.directorLabel.textContent=info.label;
  el.directorCounter.textContent=info.counter;
  el.directorPrev.disabled=info.atStart;
  el.directorNext.disabled=info.atEnd;
  const marks=[info.scene.video?'klip':''].concat(info.scene.choices?.length?['scena z wyborami']:[]).filter(Boolean);
  el.directorNote.textContent=`${marks.length?marks.join(' · ')+' · ':''}Podgląd nie trafia do zapisu ani do archiwum zakończeń.`;
}
function renderDirector(){
  const groups=buildSceneIndex(world);
  el.directorList.replaceChildren(...groups.map(group=>{
    const section=document.createElement('section'); section.className='director-mission';
    const head=document.createElement('div'); head.className='director-mission-head';
    const number=document.createElement('span'); number.textContent=group.number?`MISJA ${group.number}`:'WĘZEŁ';
    const title=document.createElement('b'); title.textContent=group.title;
    const count=document.createElement('small'); count.textContent=`${group.scenes.length} scen`;
    head.append(number,title,count);
    const rows=group.scenes.map(scene=>{
      const button=document.createElement('button'); button.type='button'; button.className='director-scene';
      const current=director.active&&director.target?.missionId===group.missionId&&director.target.sceneIndex===scene.index;
      if(current) button.classList.add('is-current');
      button.setAttribute('aria-current',String(current));
      const index=document.createElement('span'); index.className='director-scene-index'; index.textContent=String(scene.index+1).padStart(2,'0');
      const cell=document.createElement('span'); cell.className='director-scene-title';
      const name=document.createElement('b'); name.textContent=scene.title;
      const meta=document.createElement('small'); meta.textContent=[scene.kicker,scene.location].filter(Boolean).join(' · ');
      cell.append(name,meta);
      const marks=document.createElement('span'); marks.className='director-scene-marks'; marks.textContent=(getOverride(edition,scene.id)?'✎ ':'')+(scene.hasChoices?'↗':scene.hasInspect?'◈':scene.hasVideo?'▷':'');
      button.append(index,cell,marks);
      button.onclick=()=>enterPreview(group.missionId,scene.index);
      return button;
    });
    section.append(head,...rows);
    return section;
  }));
  el.directorFoot.textContent=`${groups.reduce((total,group)=>total+group.scenes.length,0)} scen · ${groups.length} węzłów`;
}
function enterPreview(missionId,scene=0){
  const target=previewTarget(world,missionId,scene);
  if(!target){announce('Ta scena nie istnieje w grafie opowieści.');return false;}
  if(!director.active){
    director.resume=engine.state;
    director.introWasOpen=!el.introScreen.hidden;
    director.active=true;
    engine.silent=true;
  }
  director.target=target;
  engine.state=previewState(director.resume,target);
  paused=false; el.pauseOverlay.hidden=true; el.storyScreen.classList.remove('is-paused');
  el.chapterCard.hidden=true;
  closeDrawer();
  el.introScreen.hidden=true; el.storyScreen.hidden=false;
  render(); syncDirectorBar();
  el.directorBar.querySelector('button')?.focus({preventScroll:true});
  announce('Podgląd sceny — zapis i archiwum zakończeń zostają nietknięte.');
  return true;
}
function previewLink(link=director.target){
  if(!link) return '';
  const params=new URLSearchParams({mission:link.missionId});
  const scene=sceneAt(world,link);
  if(scene?.id) params.set('scene',scene.id);
  params.set('view','preview');
  return `${shareBase()}?${params}`;
}
async function copyPreviewLink(){
  if(!director.active) return;
  const url=previewLink();
  try{await globalThis.navigator.clipboard.writeText(url);announce('Link do tej sceny skopiowany.');}
  catch{announce(`Link do sceny: ${url}`);}
}
function stepPreviewBy(delta){
  if(!director.active) return false;
  const next=stepPreview(world,director.target,delta);
  if(!next) return false;
  const moved=next.sceneIndex!==director.target.sceneIndex;
  director.target=next;
  engine.state=previewState(director.resume,next);
  render(); syncDirectorBar();
  return moved;
}
function exitPreview(silent=false){
  if(!director.active) return false;
  engine.state=director.resume;
  engine.silent=false;
  director.active=false; director.target=null; director.resume=null;
  el.directorBar.hidden=true;
  const introWasOpen=director.introWasOpen;
  director.introWasOpen=false;
  if(silent) return true;
  if(introWasOpen){el.storyScreen.hidden=true;el.introScreen.hidden=false;el.introScreen.classList.toggle('has-link',Boolean(pendingLink));}
  else render();
  el.saveStatus.textContent='Zapis lokalny';
  announce('Podgląd zakończony — wróciłeś do swojej sceny.');
  return true;
}
/* ------------------------------ edytor scen ------------------------------ */
// Zmiana tekstu na ekranie + wybór key frame w tle. Edycje lokalne trzyma
// localStorage (warstwa lokalna), a world.sceneEditions z data.js tworzy
// warstwę opublikowaną — obie scala edition-engine.mergeEditions.
const editionTargetScene = () => getScene(world, engine.state);
const editionTargetMission = () => getMission(world, engine.state);
const editionOriginalImage = sceneId => (originalOf(sceneId) || {}).image || '';
function editionSource(sceneId) {
  if (getOverride(localEdition, sceneId)) return 'Twoja wersja';
  if (getOverride(edition, sceneId)) return 'edycja opublikowana';
  return 'oryginał';
}
function openEditionEditor() {
  const scene = editionTargetScene();
  if (!scene) { announce('Najpierw wejdź w opowieść — dopiero wtedy edytujesz scenę.'); return; }
  openDrawer('editionDrawer');
}
function renderEditionDrawer() {
  const scene = editionTargetScene();
  if (!scene) return;
  const mission = editionTargetMission();
  editor.sceneId = scene.id;
  editor.image = scene.image || '';
  editor.dirty = false;
  el.editionTitle.textContent = scene.title;
  el.editionMeta.textContent = [mission?.title, scene.id, `źródło: ${editionSource(scene.id)}`].filter(Boolean).join(' · ');
  // WYSIWYG: to, co widać na ekranie (wariant warunkowy albo tekst), trafia do pola.
  el.editionText.value = resolveConditionalText(scene.conditionText, engine.state) || scene.text || '';
  const line = resolveSceneDialogue(scene, engine.state);
  el.editionDialogue.hidden = !line;
  if (line) { el.editionSpeaker.value = line.speaker || ''; el.editionLine.value = line.text || ''; }
  el.editionHeadTitle.value = scene.title || '';
  el.editionHeadKicker.value = scene.kicker || '';
  el.editionHeadLocation.value = scene.location || '';
  el.editionHeadCaption.value = scene.caption || '';
  el.editionCustomFrame.value = '';
  // Warianty warunkowe: struktura z oryginału, wartości z nadpisów.
  const original = originalOf(scene.id) || {};
  const origVariants = (original.dialogue && original.dialogue.variants) || [];
  el.editionVariants.hidden = !origVariants.length;
  el.editionVariants.querySelectorAll('.edition-variant').forEach(row => row.remove());
  if (!el.editionVariants.hidden) {
    const patches = new Map((((edition.scenes || {})[scene.id] || {}).dialogueVariants || []).map(item => [item.i, item]));
    el.editionVariants.append(...origVariants.map((variant, i) => {
      const patch = patches.get(i);
      const row = document.createElement('div');
      row.className = 'edition-variant';
      row.dataset.variantIndex = String(i);
      const chip = document.createElement('small');
      chip.className = 'edition-when';
      const activeIndex = line && typeof line.variantIndex === 'number' && line.variantIndex > 0 ? line.variantIndex - 1 : -1;
      chip.textContent = describeWhen(variant.when) + (i === activeIndex ? ' ▸ TERAZ' : '');
      if (i === activeIndex) row.classList.add('is-now');
      const input = document.createElement('input');
      input.type = 'text'; input.maxLength = 800;
      input.value = patch && patch.text ? patch.text : variant.text || '';
      input.dataset.role = 'text';
      input.setAttribute('aria-label', `Wariant ${i + 1} — tekst`);
      input.oninput = editionTouched;
      row.append(chip, input);
      if (variant.speaker) {
        const speaker = document.createElement('input');
        speaker.type = 'text'; speaker.maxLength = 40;
        speaker.value = patch && patch.speaker ? patch.speaker : variant.speaker;
        speaker.dataset.role = 'speaker';
        speaker.placeholder = 'mówca';
        speaker.setAttribute('aria-label', `Wariant ${i + 1} — mówca`);
        speaker.oninput = editionTouched;
        row.append(speaker);
      }
      return row;
    }));
    const baseForced = Boolean((((edition.scenes || {})[scene.id] || {}).dialogue || {}).text);
    el.editionVariants.querySelectorAll('.edition-variant-now').forEach(node => node.remove());
    const nowNote = document.createElement('p');
    nowNote.className = 'setting-note edition-variant-now';
    nowNote.textContent = baseForced
      ? 'Teraz na ekranie: Twoja linia bazowa (nadpis) — zastępuje warianty.'
      : line && line.variantIndex > 0
        ? `Teraz na ekranie: wariant ${line.variantIndex} — jego warunek jest spełniony w tym stanie gry.`
        : 'Teraz na ekranie: linia bazowa — żaden warunek wariantu nie jest teraz spełniony.';
    el.editionVariants.append(nowNote);
  }
  // Ślad do zbadania.
  const origInspect = original.inspect || null;
  el.editionInspect.hidden = !origInspect;
  if (origInspect) {
    const insp = (((edition.scenes || {})[scene.id] || {}).inspect) || {};
    el.editionInspectItem.value = insp.item !== undefined ? insp.item : origInspect.item || '';
    el.editionInspectClue.value = insp.clue !== undefined ? insp.clue : origInspect.clue || '';
  }
  // Karta misji sceny: tytuł/rozdział/lokacja/opis z nadpisem lokalnym.
  const missionId = missionOfScene(scene.id);
  el.editionMission.hidden = !missionId;
  if (missionId) {
    const liveMission = (world.missions || {})[missionId] || {};
    const missionOverride = ((edition.missions || {})[missionId]) || {};
    for (const [field, element] of [['title', el.editionMissionTitle], ['chapter', el.editionMissionChapter], ['location', el.editionMissionLocation], ['description', el.editionMissionDescription]]) {
      element.value = missionOverride[field] !== undefined ? missionOverride[field] : liveMission[field] || '';
    }
    // Cele misji: struktura z oryginału, wartości z nadpisu/live.
    const missionOriginalForList = originalMission(missionId);
    const origObjectives = (missionOriginalForList && missionOriginalForList.objectives) || [];
    const liveObjectives = new Map((liveMission.objectives || []).map(objective => [objective.id, objective.text]));
    el.editionObjectives.replaceChildren(...origObjectives.map(objective => {
      const row = document.createElement('div');
      row.className = 'edition-objective';
      row.dataset.objectiveId = objective.id;
      const chip = document.createElement('small');
      chip.textContent = objective.id;
      const input = document.createElement('input');
      input.type = 'text'; input.maxLength = 200;
      input.value = (missionOverride.objectives && missionOverride.objectives[objective.id]) || liveObjectives.get(objective.id) || objective.text || '';
      input.setAttribute('aria-label', `Cel misji ${objective.id}`);
      input.oninput = editionTouched;
      row.append(chip, input);
      return row;
    }));
  }
  const choices = scene.choices || [];
  el.editionChoices.hidden = !choices.length;
  el.editionChoices.querySelectorAll('.edition-choice-row').forEach(row => row.remove());
  if (!el.editionChoices.hidden) el.editionChoices.append(...choices.map(choice => {
    const row = document.createElement('label');
    row.className = 'edition-choice-row';
    const id = document.createElement('small');
    id.textContent = choice.nextMission ? `${choice.id} → ${choice.nextMission}` : `${choice.id} → koniec`;
    const input = document.createElement('input');
    input.type = 'text'; input.maxLength = 160; input.value = choice.label || '';
    input.dataset.choiceId = choice.id;
    input.setAttribute('aria-label', `Etykieta wyboru ${choice.id}`);
    input.oninput = editionTouched;
    row.append(id, input);
    return row;
  }));
  renderEditionScenes();
  renderEditionCurrent();
  renderShotGrid();
  updateEditionStatus();
}
function renderEditionCurrent() {
  const scene = editionTargetScene();
  if (!scene) return;
  const image = editor.image || editionOriginalImage(scene.id) || scene.image || '';
  el.editionCurrentImage.src = media.image(image);
  el.editionCurrentLabel.textContent = editor.dirty ? `${image} · niezapisane` : `${image} · ${editionSource(scene.id)}`;
}
function markEditionTiles() {
  for (const tile of editionTiles) {
    const selected = tile.image === editor.image;
    tile.button.classList.toggle('is-selected', selected);
    tile.button.setAttribute('aria-pressed', String(selected));
  }
}
function editionTile(image, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'edition-tile';
  button.title = label;
  button.setAttribute('aria-label', `Kadr w tle: ${label}`);
  button.setAttribute('aria-pressed', 'false');
  const img = document.createElement('img');
  img.src = media.image(image);
  img.alt = '';
  img.loading = 'lazy';
  const badge = document.createElement('span');
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = label.split(' — ')[0];
  button.append(img, badge);
  button.addEventListener('click', () => {
    editor.image = image;
    editor.dirty = true;
    renderEditionCurrent();
    markEditionTiles();
    updateEditionStatus();
  });
  return { image, button };
}
async function loadShotCatalog() {
  if (shotCatalog !== null) return shotCatalog;
  shotCatalog = [];
  try {
    const response = await fetch('../assets/data/shots.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const shots = Array.isArray(data?.shots) ? data.shots : Array.isArray(data) ? data : [];
    shotCatalog = shots.map(shot => {
      const webp = typeof shot.webp === 'string' ? shot.webp : '';
      const image = webp.replace(/^assets\/img-webp\//, '');
      if (!image || image.includes('..')) return null;
      const title = shot.title_pl || shot.title || shot.id || image;
      const badge = shot.n != null ? String(shot.n).padStart(2, '0') : '·';
      return { image, label: `${badge} — ${title}` };
    }).filter(Boolean);
  } catch { shotCatalog = []; }
  return shotCatalog;
}
async function renderShotGrid() {
  const scene = editionTargetScene();
  if (!scene) return;
  const original = editionOriginalImage(scene.id) || scene.image || '';
  editionTiles = [];
  if (shotCatalog === null) el.editionGridNote.textContent = 'Odczytuję katalog kadrów…';
  const shots = await loadShotCatalog();
  const custom = editor.image && editor.image !== original && !shots.some(shot => shot.image === editor.image)
    ? [editionTile(editor.image, 'Własny kadr — z adresu lub ścieżki')] : [];
  const tiles = [...custom, editionTile(original, 'Oryginał — kadr z tej sceny'), ...shots.map(shot => editionTile(shot.image, shot.label))];
  editionTiles = tiles;
  el.editionGrid.replaceChildren(...tiles.map(tile => tile.button));
  if (shots.length) el.editionGridNote.textContent = `${shots.length} kadrów w katalogu · kliknij, aby zmienić tło — potem „Zapisz”.`;
  else el.editionGridNote.textContent = 'Katalog kadrów niedostępny (offline?) — zmiana tekstu i kafel „Oryginał” działają dalej.';
  markEditionTiles();
}
function updateEditionStatus() {
  el.editionStatus.textContent = editor.dirty
    ? 'Niezapisane zmiany — naciśnij Zapisz'
    : `Zapis lokalny · scen zmienionych: ${countOverrides(localEdition)}`;
  if (el.editionUndo) {
    el.editionUndo.disabled = editionHistoryAt <= 0;
    el.editionRedo.disabled = editionHistoryAt >= editionHistory.length - 1;
  }
}
function applyEditionState(next) {
  const stored = saveEdition(next);
  localEdition = next;
  edition = mergeEditions(world.sceneEditions, localEdition);
  applyEdition(world, edition);
  render();
  if (activeDrawer === 'editionDrawer') renderEditionDrawer();
  return stored;
}
function recordEditionHistory(next) {
  editionHistory.splice(editionHistoryAt + 1);
  editionHistory.push(next);
  if (editionHistory.length > 60) editionHistory.shift();
  editionHistoryAt = editionHistory.length - 1;
}
function commitEdition(next, message) {
  const stored = applyEditionState(next);
  recordEditionHistory(next);
  announce(stored ? message : `${message} Pamięć przeglądarki zablokowana — edycja obowiązuje tylko w tej sesji.`);
}
function undoEdition() {
  if (editionHistoryAt <= 0) { announce('Brak wcześniejszych zmian do cofnięcia.'); return; }
  editionHistoryAt -= 1;
  applyEditionState(editionHistory[editionHistoryAt]);
  announce('Cofnięto ostatnią zmianę.');
}
function redoEdition() {
  if (editionHistoryAt >= editionHistory.length - 1) { announce('Brak zmian do ponowienia.'); return; }
  editionHistoryAt += 1;
  applyEditionState(editionHistory[editionHistoryAt]);
  announce('Ponowiono zmianę.');
}
// Formularz edytora -> warstwa edycji: pole równe oryginałowi kasuje nadpis.
function applyFormToEdition(base) {
  const scene = editionTargetScene();
  if (!scene) return base;
  const original = originalOf(scene.id) || {};
  let next = setSceneText(base, scene.id, el.editionText.value.replace(/\r\n?/g, '\n').trim());
  if (!el.editionDialogue.hidden) {
    const speaker = el.editionSpeaker.value.replace(/\s+/g, ' ').trim().slice(0, 40);
    const spoken = el.editionLine.value.replace(/\r\n?/g, '\n').trim();
    // Linia bazowa: nie twórz nadpisu, gdy pole pokuje oryginał albo tekst
    // istniejącego wariantu (WYSIWYG) — inaczej zapis zabiłby warianty.
    const origin = original.dialogue || {};
    const originText = String(origin.text || '').replace(/\r\n?/g, '\n').trim();
    const variantTexts = (origin.variants || []).map(v => String(v.text || '').replace(/\r\n?/g, '\n').trim());
    const originSpeaker = String(origin.speaker || '').replace(/\s+/g, ' ').trim();
    const variantSpeakers = (origin.variants || []).map(v => String(v.speaker || '').replace(/\s+/g, ' ').trim());
    const textIsOriginal = spoken === originText || variantTexts.includes(spoken);
    const speakerIsOriginal = speaker === originSpeaker || variantSpeakers.includes(speaker);
    const keepOriginalLine = textIsOriginal && speakerIsOriginal;
    next = setSceneDialogue(next, scene.id, !spoken || keepOriginalLine ? null : { speaker, text: spoken });
  }
  // Warianty: pole równe oryginałowi kasuje nadpis tego wariantu.
  if (!el.editionVariants.hidden) {
    const origVars = (original.dialogue && original.dialogue.variants) || [];
    for (const row of el.editionVariants.querySelectorAll('.edition-variant')) {
      const i = Number(row.dataset.variantIndex);
      const origVariant = origVars[i];
      if (!origVariant) continue;
      const textInput = row.querySelector('input[data-role="text"]');
      const speakerInput = row.querySelector('input[data-role="speaker"]');
      const textValue = (textInput && textInput.value || '').replace(/\r\n?/g, '\n').trim();
      const speakerValue = (speakerInput && speakerInput.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const sameText = textValue === String(origVariant.text || '').replace(/\r\n?/g, '\n').trim();
      const sameSpeaker = !speakerInput || speakerValue === String(origVariant.speaker || '').replace(/\s+/g, ' ').trim();
      next = setDialogueVariant(next, scene.id, i, {
        text: sameText ? '' : textValue,
        speaker: sameSpeaker ? '' : speakerValue,
      });
    }
  }
  // Ślad: pole równe oryginałowi kasuje nadpis.
  if (!el.editionInspect.hidden && original.inspect) {
    const itemValue = el.editionInspectItem.value.replace(/\s+/g, ' ').trim().slice(0, 60);
    const clueValue = el.editionInspectClue.value.replace(/\s+/g, ' ').trim().slice(0, 300);
    const sameItem = itemValue === String(original.inspect.item || '').replace(/\s+/g, ' ').trim();
    const sameClue = clueValue === String(original.inspect.clue || '').replace(/\s+/g, ' ').trim();
    next = setSceneInspect(next, scene.id, {
      item: sameItem ? '' : itemValue,
      clue: sameClue ? '' : clueValue,
    });
  }
  // Kadr równy oryginałowi kasuje pole — dzięki temu wraca też klip sceny.
  next = editor.image && editor.image !== (original.image || '') ? setSceneImage(next, scene.id, editor.image) : setSceneImage(next, scene.id, '');
  const header = {};
  for (const [field, element] of [['title', el.editionHeadTitle], ['kicker', el.editionHeadKicker], ['location', el.editionHeadLocation], ['caption', el.editionHeadCaption]]) {
    const value = (element.value || '').replace(/\s+/g, ' ').trim();
    const origin = String(original[field] || '').replace(/\s+/g, ' ').trim();
    header[field] = value === origin ? '' : value;
  }
  next = setSceneHeader(next, scene.id, header);
  for (const input of el.editionChoices.querySelectorAll('input[data-choice-id]')) {
    const id = input.dataset.choiceId;
    const origin = ((original.choices || []).find(choice => choice.id === id) || {}).label || '';
    const value = input.value.replace(/\s+/g, ' ').trim();
    next = setChoiceLabel(next, scene.id, id, value === origin ? '' : value);
  }
  // Karta misji: pole równe oryginałowi kasuje nadpis.
  if (!el.editionMission.hidden) {
    const missionId = missionOfScene(scene.id);
    const missionOriginal = missionId && originalMission(missionId);
    if (missionOriginal) {
      const header = {};
      for (const [field, element] of [['title', el.editionMissionTitle], ['chapter', el.editionMissionChapter], ['location', el.editionMissionLocation], ['description', el.editionMissionDescription]]) {
        const value = (element.value || '').replace(/\s+/g, ' ').trim();
        const origin = String(missionOriginal[field] || '').replace(/\s+/g, ' ').trim();
        header[field] = value === origin ? '' : value;
      }
      next = setMissionHeader(next, missionId, header);
      for (const row of el.editionObjectives.querySelectorAll('.edition-objective')) {
        const objectiveId = row.dataset.objectiveId;
        const origObjective = (missionOriginal.objectives || []).find(item => item.id === objectiveId);
        if (!origObjective) continue;
        const input = row.querySelector('input');
        const value = ((input && input.value) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        const origin = String(origObjective.text || '').replace(/\s+/g, ' ').trim();
        next = setMissionObjective(next, missionId, objectiveId, value === origin ? '' : value);
      }
    }
  }
  return next;
}
// Podgląd na żywo: formularz nakładany na world bez zapisu; zamknięcie
// szuflady bez zapisu przywraca zapisaną wersję (closeDrawer).
function queueEditionPreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    if (activeDrawer !== 'editionDrawer') return;
    const draft = applyFormToEdition(localEdition);
    applyEdition(world, mergeEditions(world.sceneEditions, draft));
    render();
  }, 300);
}
function editionTouched() { editor.dirty = true; updateEditionStatus(); queueEditionPreview(); }
function saveEditionDraft() {
  const scene = editionTargetScene();
  if (!scene) return;
  if (editor.sceneId && editor.sceneId !== scene.id) { announce('Scena się zmieniła — zamknij edytor i otwórz go ponownie.'); return; }
  const next = applyFormToEdition(localEdition);
  commitEdition(next, `Zapisano scenę „${scene.title}” · scen zmienionych: ${countOverrides(next)}.`);
}
function resetEditionScene() {
  const scene = editionTargetScene();
  if (!scene) return;
  const next = clearSceneOverride(localEdition, scene.id);
  const left = countOverrides(next);
  commitEdition(next, left ? `Przywrócono oryginał sceny „${scene.title}” · pozostałych edycji: ${left}.` : 'Przywrócono oryginał — wszystkie sceny wróciły do wersji z data.js.');
}
function clearAllEditions() {
  if (!countOverrides(localEdition)) { announce('Brak lokalnych edycji do wyczyszczenia.'); return; }
  if (typeof confirm === 'function' && !confirm('Skasować wszystkie lokalne edycje scen? Eksport pozwala je zachować wcześniej.')) return;
  commitEdition(clearAllOverrides(), 'Wyczysto wszystkie lokalne edycje — sceny wróciły do wersji z data.js.');
}
function exportEditions() {
  const scenes = (edition && edition.scenes) || {};
  if (!Object.keys(scenes).length) { announce('Brak edycji do eksportu — najpierw zmień tekst lub kadr.'); return; }
  downloadText('scene-editions.js', editionSnippet(edition));
  announce('Pobrano scene-editions.js — wklej pole sceneEditions do world w data.js, aby edycje obowiązywały wszystkich.');
}
// Cały plik data.js z edycjami wbitymi w pola scen — szablon (nagłówek +
// walidator) bierzemy z serwowanego źródła, world leci jako JSON.
async function exportDataJs() {
  if (!countOverrides(edition)) { announce('Brak edycji do zapisu — najpierw zmień tekst, dialog lub kadr.'); return; }
  try {
    const response = await fetch('./js/data.js');
    if (!response.ok) throw new Error('template');
    const source = await response.text();
    const file = buildDataJs(source, world);
    if (!file) throw new Error('markers');
    downloadText('data.js', file);
    announce('Pobrano data.js z Twoimi edycjami — podmień cinematic/js/data.js i zbij ?v= w importach (sekcja Edytor scen w README).');
  } catch {
    announce('Nie udało się odczytać szablonu data.js — spróbuj ponownie przy działającej sieci.');
  }
}
// Wczytanie eksportu z edytora (scene-editions.js albo JSON): scalane z
// lokalną warstwą, wczytane pozycje wygrywają. Anulowanie = brak zmian.
function importEditions(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const parsed = parseEdition(String(reader.result || ''));
    if (!parsed) { announce('To nie jest plik edycji FIVE VOICES — potrzebny scene-editions.js albo JSON {scenes, missions}.'); return; }
    const merged = mergeEditions(localEdition, parsed);
    const left = countOverrides(merged);
    commitEdition(merged, `Wczytano edycje z pliku · razem pozycji: ${left}.`);
  };
  reader.onerror = () => announce('Nie udało się odczytać pliku edycji.');
  reader.readAsText(file);
}
function sceneLocationById(sceneId) {
  for (const [missionId, mission] of Object.entries(world.missions)) {
    const index = mission.scenes.findIndex(item => item.id === sceneId);
    if (index >= 0) return { missionId, index, scene: mission.scenes[index] };
  }
  return null;
}
// Lista wszystkich edytowanych scen (wielu klatek/dialogów naraz) — klik
// przenosi podgląd i odświeża edytor na wskazanej scenie.
function missionOfScene(sceneId) {
  for (const [missionId, mission] of Object.entries(world.missions || {})) {
    if ((mission.scenes || []).some(scene => scene.id === sceneId)) return missionId;
  }
  return null;
}
function describeWhen(when) {
  const bits = [];
  for (const [key, value] of Object.entries((when && when.flags) || {})) bits.push(value === true ? key : `${key}=${value}`);
  for (const [key, value] of Object.entries((when && when.relationships) || {})) bits.push(`${key}${value && value.min != null ? ' ≥' + value.min : ''}`);
  return bits.join(' · ') || 'bez warunku';
}
function renderEditionScenes() {
  const box = el.editionScenes;
  if (!box) return;
  const edited = (edition && edition.scenes) || {};
  const marksOf = override => [override.text && 'tekst', override.dialogue && 'dialog', override.image && 'kadr',
    (override.title || override.kicker || override.location || override.caption) && 'nagłówek',
    override.choiceLabels && 'wybory', override.dialogueVariants && 'warianty', override.inspect && 'ślad'].filter(Boolean).join(' · ') || 'edycja';
  const query = (el.editionSceneSearch?.value || '').trim().toLowerCase();
  let entries;
  if (query) {
    // Wyszukiwarka obejmuje WSZYSTKIE sceny — skocz do dowolnej, nie tylko edytowanej.
    entries = [];
    const seen = new Set();
    for (const missionId of [...(world.missionOrder || []), ...Object.keys(world.missions)]) {
      if (seen.has(missionId)) continue;
      seen.add(missionId);
      for (const scene of (world.missions[missionId]?.scenes) || []) {
        if (!`${scene.title} ${scene.id}`.toLowerCase().includes(query)) continue;
        entries.push({ sceneId: scene.id, title: scene.title, marks: edited[scene.id] ? marksOf(edited[scene.id]) : null });
      }
    }
  } else {
    entries = [];
    // Najpierw karty misji (skok do pierwszej sceny misji — blok misji się wypełni).
    for (const [missionId, override] of Object.entries((edition && edition.missions) || {})) {
      const mission = (world.missions || {})[missionId];
      const firstScene = mission && (mission.scenes || [])[0];
      if (!firstScene) continue;
      const marks = [override.title && 'tytuł', override.chapter && 'rozdział', override.location && 'lokacja',
        override.description && 'opis', override.objectives && 'cele'].filter(Boolean).join(' · ') || 'karta misji';
      entries.push({ sceneId: firstScene.id, title: `${mission.title || missionId} — karta misji`, marks });
    }
    for (const sceneId of Object.keys(edited)) {
      const at = sceneLocationById(sceneId);
      if (at) entries.push({ sceneId, title: at.scene.title, marks: marksOf(edited[sceneId]) });
    }
  }
  box.replaceChildren();
  box.hidden = entries.length === 0 && !query;
  if (!entries.length) {
    if (query) {
      const none = document.createElement('p');
      none.className = 'setting-note';
      none.textContent = 'Brak scen pasujących do zapytania.';
      box.append(none);
    }
    return;
  }
  const label = document.createElement('p');
  label.className = 'setting-note';
  label.textContent = query
    ? `Sceny pasujące (${entries.length}) — kliknij, aby przejść:`
    : `Twoje edycje (${entries.length}) — kliknij, aby przejść do sceny:`;
  box.append(label);
  for (const entry of entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'edition-jump';
    button.textContent = entry.marks ? `${entry.title} — ${entry.marks}` : entry.title;
    button.addEventListener('click', () => jumpToEditedScene(entry.sceneId));
    box.append(button);
  }
}
function jumpToEditedScene(sceneId) {
  const at = sceneLocationById(sceneId);
  if (!at) return;
  enterPreview(at.missionId, at.index);
  openDrawer('editionDrawer');
}
function showMissionTab(tab) { uiSound.setEnabled(sfxEnabled()); uiSound.play('paper'); const board=tab==='evidence'; el.missionJournal.hidden=board; el.evidenceBoard.hidden=!board; el.journalTab.classList.toggle('is-active',!board); el.evidenceTab.classList.toggle('is-active',board); el.journalTab.setAttribute('aria-selected',String(!board)); el.evidenceTab.setAttribute('aria-selected',String(board)); if(board)renderEvidenceBoard(); }
function togglePause(value=!paused) { paused=value; el.pauseOverlay.hidden=!paused; el.pauseButton.setAttribute('aria-pressed',String(paused)); el.storyScreen.classList.toggle('is-paused',paused); if(paused){slider.stopAuto();audioEngine.pause();el.dialogueAudio.pause();sfx.pause();score.pause();uiSound.stop();uiSound.setEnabled(false);el.sceneVideo.pause();} else {uiSound.setEnabled(sfxEnabled());render();sfx.resume();score.resume();const scene=getScene(world,engine.state);if(scene?.video)el.sceneVideo.play().catch(()=>{});} }
function renderControls() {
  const groups = CONTROL_GROUPS.map(group => {
    const section = document.createElement('div');
    section.className = 'controls-group';
    const title = document.createElement('h4');
    title.textContent = group.title;
    const list = document.createElement('ul');
    for (const row of group.rows) {
      const item = document.createElement('li');
      const keys = document.createElement('span');
      keys.className = 'controls-keys';
      for (const key of row.keys) {
        const chip = document.createElement('kbd');
        chip.textContent = aliasKey(key);
        keys.append(chip);
      }
      const label = document.createElement('span');
      label.className = 'controls-label';
      label.textContent = row.label;
      item.append(keys, label);
      list.append(item);
    }
    section.append(title, list);
    return section;
  });
  el.controlsList.replaceChildren(...groups);
  el.introHint.textContent = introHint();
}
function populateSettings() {
  for(const [value,item] of Object.entries(layouts)){const opt=document.createElement('option');opt.value=value;opt.textContent=item.label;el.layoutSelect.append(opt);}
  for(const [value,item] of Object.entries(palettes)){const opt=document.createElement('option');opt.value=value;opt.textContent=item.label;el.paletteSelect.append(opt);}
  for(const [value,item] of Object.entries(fonts.main)){const opt=document.createElement('option');opt.value=value;opt.textContent=item.label;el.fontMainSelect.append(opt);}
  for(const [value,item] of Object.entries(fonts.hand)){const opt=document.createElement('option');opt.value=value;opt.textContent=item.label;el.fontHandSelect.append(opt);}
  el.layoutSelect.value=engine.state.preferences.layout;el.paletteSelect.value=engine.state.preferences.palette;
  for(const [value,label] of Object.entries({s:'Mały',m:'Średni (domyślny)',l:'Duży',xl:'Bardzo duży'})){const opt=document.createElement('option');opt.value=value;opt.textContent=label;el.textSizeSelect.append(opt);}
  el.fontMainSelect.value=engine.state.preferences.fontMain||'manrope';el.fontHandSelect.value=engine.state.preferences.fontHand||'caveat';
  el.textSizeSelect.value=engine.state.preferences.textSize||'m';
}
function bind() {
  el.projectionButton.onclick = openProjection;
  el.projectionClose.onclick = closeProjection;
  el.projectionPlay.onclick = toggleProjectionPlay;
  el.projectionVideo.addEventListener('timeupdate', syncProjectionTime);
  el.projectionVideo.addEventListener('play', syncProjectionTime);
  el.projectionVideo.addEventListener('pause', syncProjectionTime);
  el.projectionVideo.addEventListener('ended', () => { syncProjectionTime(); announce('Koniec projekcji aktu I.'); });
  el.trailerButton.onclick = openTrailer;
  el.trailerClose.onclick = closeTrailer;
  el.trailerPause.onclick = toggleTrailerPause;
  el.trailerNext.onclick = nextTrailerBeat;
  el.trailerCredits.onclick = () => { closeTrailer(); openCredits(); };
  el.openCodex.onclick = () => { openDrawer('codexDrawer'); loadBridge(); };
  el.codexSearch.oninput = () => { codexQuery = el.codexSearch.value.trim(); renderCodex(); };
  el.openEndings.onclick = () => openDrawer('endingsDrawer');
  el.galleryButton.onclick = () => openDrawer('endingsDrawer');
  el.exportSave.onclick = exportRunSave;
  el.importSave.onclick = () => el.importFile.click();
  el.importFile.onchange = () => importRunSave(el.importFile.files?.[0]);
  updateEndingsCount();
  el.chapterCard.onclick = hideChapterCard;
  el.chapterCardSkip.onclick = event => { event.stopPropagation(); hideChapterCard(); };
  el.creditsButton.onclick = openCredits;
  el.creditsClose.onclick = closeCredits;
  el.cinemaToggle.onchange = () => {
    engine.updatePreference('cinema', el.cinemaToggle.checked);
    setTheme();
    if (!el.cinemaToggle.checked) hideChapterCard();
    announce(el.cinemaToggle.checked ? 'Tryb kinowy włączony.' : 'Tryb kinowy wyłączony.');
  };
  el.startButton.onclick=()=>begin(false,pendingLink);
  el.continueButton.onclick=()=>{if(pendingLink&&!confirm('Kontynuować własny zapis zamiast odtwarzać trasę z linku?'))return;begin(true);};
  el.linkReplayButton.onclick=()=>begin(false,pendingLink);
  el.linkPreviewButton.onclick=()=>{if(pendingLink&&enterPreview(pendingLink.missionId,pendingLink.sceneId))announce('Podgląd z linku — zapis zostaje nietknięty.');};
  el.linkIgnoreButton.onclick=()=>{pendingLink=null;el.introLink.hidden=true;el.introScreen.classList.remove('has-link');globalThis.history?.replaceState(null,'',globalThis.location?.pathname||'');announce('Link pominięty — zagrasz własną wersję.');};
  el.printDossierButton.onclick=printDossier;
  el.codexPrintButton.onclick=printDossier;
  el.endingCardButton.onclick=()=>{const file=downloadEndingCard(world,engine.state,{baseUrl:shareBase()});announce(file?`Karta zakończenia zapisana: ${file}`:'Przeglądarka nie pozwoliła zapisać karty.');};
  el.shareRunButton.onclick=async()=>{
    const card=buildEndingCard(world,engine.state,{baseUrl:shareBase()});
    globalThis.history?.replaceState(null,'',runLink());
    try{
      if(globalThis.navigator?.share&&globalThis.matchMedia?.('(pointer:coarse)').matches){await globalThis.navigator.share({title:'FIVE VOICES',text:card.shareText,url:card.shareUrl});announce('Link do przebiegu wysłany.');return;}
      await globalThis.navigator.clipboard.writeText(card.shareUrl);
      announce('Link do przebiegu skopiowany do schowka.');
    }catch{announce(`Link do przebiegu: ${card.shareUrl}`);}
  };
  el.continueButtonStory.onclick=advance;el.nextButton.onclick=advance;
  el.previousButton.onclick=()=>{slider.stopAuto();if(engine.back())render();};
  el.inspectButton.onclick=inspect;
  el.openMission.onclick=()=>{openDrawer('missionDrawer');showMissionTab('journal');};el.openSettings.onclick=()=>openDrawer('settingsDrawer');
  el.openAtlas.onclick=()=>openDrawer('atlasDrawer');
  el.openDirector.onclick=()=>openDrawer('directorDrawer');
  el.openEdition.onclick=()=>openEditionEditor();
  el.directorBrowse.onclick=()=>openDrawer('directorDrawer');
  el.directorEdit.onclick=()=>openEditionEditor();
  el.editionSave.onclick=()=>saveEditionDraft();
  el.editionReset.onclick=()=>resetEditionScene();
  el.editionExport.onclick=()=>exportEditions();
  el.editionExportData.onclick=()=>exportDataJs();
  el.editionClearAll.onclick=()=>clearAllEditions();
  el.editionImport.onclick=()=>el.editionImportFile.click();
  el.editionImportFile.onchange=()=>{
    const file=el.editionImportFile.files&&el.editionImportFile.files[0];
    el.editionImportFile.value='';
    importEditions(file);
  };
  el.editionText.oninput=editionTouched;
  el.editionSpeaker.oninput=editionTouched;
  el.editionLine.oninput=editionTouched;
  for(const element of [el.editionHeadTitle,el.editionHeadKicker,el.editionHeadLocation,el.editionHeadCaption]) element.oninput=editionTouched;
  el.editionAddFrame.onclick=()=>{
    const value=el.editionCustomFrame.value.trim();
    if(!value){announce('Wklej adres obrazu (https://…) albo ścieżkę pliku.');return;}
    const isUrl=/^https?:\/\//i.test(value);
    const isPath=/^[a-zA-Z0-9/._-]+$/.test(value)&&!value.includes('..');
    if(!isUrl&&!isPath){announce('To nie wygląda na obraz — dozwolone adresy https:// oraz ścieżki bez spacji i „..”.');return;}
    editor.image=value; editor.dirty=true; el.editionCustomFrame.value='';
    renderEditionCurrent(); updateEditionStatus(); queueEditionPreview();
    renderShotGrid();
    announce('Kadr dodany do podglądu — naciśnij Zapisz, aby zostać.');
  };
  el.editionSceneSearch.oninput=()=>renderEditionScenes();
  el.editionInspectItem.oninput=editionTouched;
  el.editionInspectClue.oninput=editionTouched;
  for(const element of [el.editionMissionTitle,el.editionMissionChapter,el.editionMissionLocation,el.editionMissionDescription]) element.oninput=editionTouched;
  el.editionUndo.onclick=()=>undoEdition();
  el.editionRedo.onclick=()=>redoEdition();
  el.directorShare.onclick=copyPreviewLink;
  // From the intro: open the scene browser over a silent prologue preview; leaving
  // the preview puts the intro back exactly as it was.
  el.introDirector.onclick=()=>{if(enterPreview('prologue',0))openDrawer('directorDrawer');};
  el.directorExit.onclick=()=>exitPreview();
  el.directorPrev.onclick=()=>{if(!stepPreviewBy(-1))announce('To pierwsza scena tej misji.');};
  el.directorNext.onclick=()=>{if(!stepPreviewBy(1))announce('To ostatnia scena tej misji — wybierz inną w liście scen.');};
  el.sitPlace.onclick=()=>openDrawer('atlasDrawer');el.sitTime.onclick=()=>openDrawer('atlasDrawer');
  el.sitTension.onclick=()=>{openDrawer('missionDrawer');showMissionTab('journal');};
  el.sitEvidence.onclick=()=>{openDrawer('missionDrawer');showMissionTab('evidence');};
  el.sitObjectives.onclick=()=>{openDrawer('missionDrawer');showMissionTab('journal');};
  el.storyText.addEventListener('click',()=>{if(revealStory.isTyping)revealStory.finish();});
  el.journalTab.onclick=()=>showMissionTab('journal');el.evidenceTab.onclick=()=>showMissionTab('evidence');
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
  document.querySelectorAll('[data-close]').forEach(button=>button.onclick=closeDrawer);el.drawerBackdrop.onclick=closeDrawer;el.endingsBackdrop.onclick=closeDrawer;
  el.pauseButton.onclick=()=>togglePause();el.resumeButton.onclick=()=>togglePause(false);
  el.fullscreenButton.onclick=()=>{ if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{}); else document.exitFullscreen?.(); };
  el.dialoguePlay.onclick=()=>{ if(!playDialogue()) announce('Ta kwestia nie ma jeszcze nagrania.'); };
  el.audioButton.onclick=async()=>{const mission=getMission(world,engine.state);const scene=getScene(world,engine.state);const narration=currentNarration(mission,scene);const enabled=await audioEngine.toggle(narration.file,narrationSource(narration.file,narration.kind));narrationAuto=enabled;score.duck(enabled);el.audioButton.setAttribute('aria-pressed',String(enabled));el.audioButton.classList.toggle('is-on',enabled);if(!enabled)announce('Narracja zatrzymana lub niedostępna.');};
  el.captionsButton.onclick=()=>{engine.updatePreference('captions',!engine.state.preferences.captions);render();};
  el.autoButton.onclick=()=>{engine.updatePreference('autoPlay',!engine.state.preferences.autoPlay);render();announce(engine.state.preferences.autoPlay?'Automatyczne przewijanie włączone.':'Automatyczne przewijanie wyłączone.');};
  el.autoSetting.onchange=()=>{engine.updatePreference('autoPlay',el.autoSetting.checked);render();};
  el.autoSpeed.onchange=()=>{engine.updatePreference('autoSpeed',Number(el.autoSpeed.value));render();};
  el.layoutSelect.onchange=()=>{
    engine.updatePreference('layout',el.layoutSelect.value);
    const preset=layouts[el.layoutSelect.value];
    if(preset?.toggles){
      for(const [key,value] of Object.entries(preset.toggles)) engine.updatePreference(key,value);
      announce(`Układ ${preset.label} — preset włączył swoje przełączniki.`);
    }
    render();
  };
  el.paletteSelect.onchange=()=>{engine.updatePreference('palette',el.paletteSelect.value);render();};
  el.fontMainSelect.onchange=()=>{engine.updatePreference('fontMain',el.fontMainSelect.value);render();announce('Główna czcionka zmieniona.');};
  el.fontHandSelect.onchange=()=>{engine.updatePreference('fontHand',el.fontHandSelect.value);render();announce('Czcionka odręczna zmieniona.');};
  el.textSizeSelect.onchange=()=>{engine.updatePreference('textSize',el.textSizeSelect.value);render();announce('Rozmiar tekstu zmieniony.');};
  el.motionToggle.onchange=()=>{engine.updatePreference('reducedMotion',el.motionToggle.checked);render();};
  el.narrationSelect.onchange=()=>{
    engine.updatePreference('narration', normalisePreference(el.narrationSelect.value));
    announce(`Lektor: ${NARRATION_LABEL[engine.state.preferences.narration]}.`);
    render();
  };
  el.sfxToggle.onchange=()=>{
    engine.updatePreference('sfx',el.sfxToggle.checked);
    const mission=getMission(world,engine.state),scene=getScene(world,engine.state),situation=getSituation(world,engine.state,mission,scene);
    sfx.setEnabled(el.sfxToggle.checked&&!paused);
    uiSound.setEnabled(el.sfxToggle.checked);
    if(el.sfxToggle.checked){const cue=resolveCue(world,engine.state,mission,scene,situation,situation.tension.level);sfx.ambient(cue.ambient);lastSfxOn=true;lastSceneKey=`${engine.state.missionId}:${engine.state.sceneIndex}`;announce('Dźwięki sceny włączone.');}
    else {lastSfxOn=false;announce('Dźwięki sceny wyciszone.');}
  };
  el.bridgeSlider.oninput=()=>setBridgeSplit(Number(el.bridgeSlider.value));
  el.musicToggle.onchange=()=>{
    engine.updatePreference('music',el.musicToggle.checked);
    score.setEnabled(el.musicToggle.checked&&!paused);
    if(el.musicToggle.checked){const mission=getMission(world,engine.state),scene=getScene(world,engine.state),situation=getSituation(world,engine.state,mission,scene);score.play(resolveScore(world,engine.state,situation));score.duck(Boolean(audioEngine.enabled));}
    announce(el.musicToggle.checked?'Muzyka włączona.':'Muzyka wyciszona.');
  };
  el.restartButton.onclick=()=>{if(confirm('Usunąć zapis i rozpocząć opowieść od początku?')){if(director.active)exitPreview(true);clearSave();audioEngine.stop();closeDrawer();engine.restart();endingRecorded=false;shownChapters.clear();render();announce('Nowa opowieść gotowa.');}};
  el.replayButton.onclick=()=>{audioEngine.stop();el.dialogueAudio.pause();pendingDialogue='';narrationAuto=false;engine.restart();el.storyScreen.hidden=true;el.introScreen.hidden=false;el.continueButton.hidden=true;};
  document.addEventListener('keydown',event=>{
    const modal = activeModal();
    if (modal && event.key === 'Tab') { trapTab(modal, event); return; }
    if(!el.projectionScreen.hidden){ if(event.key==='Escape'){event.preventDefault();closeProjection();} return; }
    if(!el.trailerScreen.hidden){ if(event.key==='Escape'){event.preventDefault();closeTrailer();} else if(event.key==='ArrowRight'||event.key===' '){event.preventDefault();nextTrailerBeat();} else if(event.key==='p'||event.key==='P'){toggleTrailerPause();} return; }
    if(!el.creditsScreen.hidden){ if(event.key==='Escape'){event.preventDefault();closeCredits();} return; }
    if(!el.chapterCard.hidden){ if([' ','Enter','Escape','ArrowRight'].includes(event.key)){event.preventDefault();hideChapterCard();} return; }
    if(event.key==='Escape'){if(activeDrawer)closeDrawer();else if(director.active)exitPreview();else if(paused)togglePause(false);else if(!el.storyScreen.hidden)togglePause(true);return;}
    if(activeDrawer || paused || el.storyScreen.hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))return;
    if(event.key===' '&&event.target.closest('button,a'))return;
    if(director.active){
      if(event.key==='ArrowRight'||event.key===' '){event.preventDefault();stepPreviewBy(1);return;}
      if(event.key==='ArrowLeft'||event.key==='Backspace'){event.preventDefault();stepPreviewBy(-1);return;}
    }
    if(event.key==='ArrowRight'||event.key===' '){event.preventDefault();advance();}
    if(event.key==='ArrowLeft'||event.key==='Backspace'){event.preventDefault();if(engine.back())render();}
    if(event.key==='m'||event.key==='M')openDrawer('missionDrawer');
    if(event.key==='a'||event.key==='A')openDrawer('atlasDrawer');
    if(event.key==='k'||event.key==='K')openDrawer('codexDrawer');
    if(event.key==='d'||event.key==='D')openDrawer('directorDrawer');
    if(event.key==='p'||event.key==='P')togglePause();
  });
  slider.bindGestures(el.storyScreen,()=>{if(engine.back())render();},advance);
  if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
    window.addEventListener('beforeprint',()=>renderPrintSheet());
    // The ending card is embedded as a data URL; drop it once the sheet is done
    // so a long session does not keep a megabyte of PNG in the DOM.
    window.addEventListener('afterprint',()=>el.printSheet.querySelector('.print-card')?.remove());
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){slider.stopAuto();audioEngine.pause();}else if(narrationAuto&&!paused&&!el.storyScreen.hidden)render();});
  document.addEventListener('fullscreenchange',()=>{el.fullscreenButton.setAttribute('aria-pressed',String(Boolean(document.fullscreenElement)));});
}

applyEdition(world, edition);
const errors=validateWorld();
if(errors.length) console.error('[cinematic] Invalid story graph',errors);
const cover=mediaURL('cover/key-art-warsaw-dusk.webp');el.introImage.style.backgroundImage=`linear-gradient(90deg,rgba(5,8,13,.76),rgba(5,8,13,.08)),url("${cover}")`;
populateSettings();renderControls();bind();
showSharedLink(pendingLink);
registerOffline();
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  window.addEventListener('offline',()=>{el.offlineNote&&(el.offlineNote.textContent='Brak sieci — grasz z pamięci przeglądarki.');announce('Brak sieci. Gra działa dalej z pamięci offline.');});
  window.addEventListener('online',()=>{el.offlineNote&&(el.offlineNote.textContent='Sieć wróciła — nowe pliki pobiorą się same.');});
}
if(pendingLink?.view==='preview') enterPreview(pendingLink.missionId,pendingLink.sceneId);

// Deep link from CITY REBORN: ?place=<atlas id> opens the atlas on that place,
// so a plate can send a reader back to the story location it belongs to.
// (main's parseDeepLink handles ?mission=; this handles ?place=.)
(() => {
  const search = (typeof window !== 'undefined' && window.location?.search) || '';
  const wanted = new URLSearchParams(search).get('place');
  if (!wanted) return;
  const place = (world.atlas?.places || []).find(item => item.id === wanted);
  if (!place) return;
  // Order matters: renderAtlas() re-selects the current scene at its end, so the
  // link has to set the target first and render afterwards. Calling selectPlace()
  // before the first render would be overwritten and the atlas would land on the
  // scene the player happens to be in.
  atlasSelected = place.id;
  openDrawer('atlasDrawer');
  renderAtlas();
})();

if(hasSavedRun){el.continueButton.hidden=false;el.continueButton.textContent=`Kontynuuj · ${world.missions[initial.missionId]?.title || 'zapis'}`;}
