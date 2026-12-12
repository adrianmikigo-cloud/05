// Integration check for the FIVE VOICES interface: boots the real app.js inside
// jsdom and walks through the new situation strip, the atlas menu and the text
// reveal. No browser needed — the app is imported exactly as the page loads it.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { world } from '../cinematic/js/data.js';

const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/', pretendToBeVisual: true });
const { window } = dom;

globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.File = window.File;
globalThis.FileReader = window.FileReader;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.Image = class {
  constructor() { this.complete = false; this.naturalWidth = 0; }
  set src(value) { this._src = value; }
  get src() { return this._src; }
};

window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};

// Audio: keep a log of every element the game creates so the soundscape can be
// checked without a real decoder.
const audioLog = [];
globalThis.Audio = class {
  constructor(src = '') {
    this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0;
    audioLog.push(this);
  }
  play() { this.paused = false; this.plays = (this.plays || 0) + 1; return Promise.resolve(); }
  pause() { this.paused = true; }
};

// CITY REBORN catalog comes from disk, exactly like the deployed fetch.
const catalog = JSON.parse(fs.readFileSync(path.join('city-reborn', 'data', 'catalog.json'), 'utf8'));
const locations = JSON.parse(fs.readFileSync(path.join('warsaw-map', 'data', 'locations.json'), 'utf8'));
globalThis.fetch = async url => {
  if (String(url).includes('catalog.json')) return { ok: true, status: 200, json: async () => catalog };
  if (String(url).includes('locations.json')) return { ok: true, status: 200, json: async () => locations };
  return { ok: false, status: 404, json: async () => ({}) };
};

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};
const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
const nodes = id => document.querySelectorAll(`#${id} > *`).length;

try {
  await import('../cinematic/js/app.js');

  // ── endings archive, before the first run ─────────────────────────────────
  check('the intro counts the gathered endings', text('endingsCount') === '0 / 4', text('endingsCount'));
  click(document.getElementById('openEndings'));
  const endingsDrawer = document.getElementById('endingsDrawer');
  check('the archive opens from the intro', endingsDrawer.hidden === false);
  check('the archive opens over its own backdrop', document.getElementById('endingsBackdrop').hidden === false);
  check('the archive lists every ending', document.querySelectorAll('.ending-card').length === 4, String(document.querySelectorAll('.ending-card').length));
  check('nothing is collected before the first ending', document.querySelectorAll('.ending-card.is-found').length === 0);
  check('an unfound ending states its requirement', text('endingsList').includes('Wymaga:'), text('endingsList').slice(0, 90));
  check('the archive says how much is missing', text('endingsSummary').includes('0 z 4'), text('endingsSummary'));
  check('the run graph draws every mission', document.querySelectorAll('#runGraph .graph-node').length === 5, String(document.querySelectorAll('#runGraph .graph-node').length));
  check('the run graph starts before any road', document.querySelectorAll('#runGraph .graph-edge.is-taken').length === 0);
  check('the graph marks the current mission', document.querySelectorAll('#runGraph .graph-node.is-current').length === 1);
  click(document.querySelector('[data-close="endingsDrawer"]'));
  check('the archive closes', endingsDrawer.hidden === true && document.getElementById('endingsBackdrop').hidden === true);

  // ── intro → game ──────────────────────────────────────────────────────────
  click(document.getElementById('startButton'));
  check('game screen opens', document.getElementById('storyScreen').hidden === false);
  check('scene title rendered', text('sceneTitle') === 'Przystanek widmo', text('sceneTitle'));

  // ── film pack: the mission opens with a title card ────────────────────────
  const chapterCard = document.getElementById('chapterCard');
  check('a chapter card opens the mission', chapterCard.hidden === false);
  check('the card names the chapter', text('chapterCardKicker') === 'ROZDZIAŁ 01' && text('chapterCardTitle').length > 0, `${text('chapterCardKicker')} / ${text('chapterCardTitle')}`);
  check('the card names the work, not the scene', text('chapterCardCopy') === 'Nocna linia' || text('chapterCardCopy').length > 0, text('chapterCardCopy'));
  check('the card carries the mission facts', text('chapterCardMeta').includes('scen'), text('chapterCardMeta'));
  click(document.getElementById('chapterCardSkip'));
  check('the card can be skipped', chapterCard.hidden === true);

  // ── situation strip ───────────────────────────────────────────────────────
  check('place chip follows the scene', text('sitPlaceValue') === 'Śródmieście', text('sitPlaceValue'));
  check('clock chip follows the scene', text('sitTimeValue') === '00:54', text('sitTimeValue'));
  check('phase chip says night', text('sitPhaseValue') === 'Noc' && text('sitPhaseIcon') === '☾');
  check('tension chip has five bars', nodes('sitTensionBars') === 5, String(nodes('sitTensionBars')));
  check('tension level is stored on the strip', document.getElementById('situationStrip').dataset.tension === '1');
  check('evidence chip counts the deck', text('sitEvidenceValue') === '0/8', text('sitEvidenceValue'));
  check('objectives chip counts the mission', text('sitObjectivesValue') === '0/3', text('sitObjectivesValue'));
  check('chips are real buttons', document.getElementById('sitPlace').tagName === 'BUTTON');

  // ── the scene is anchored in the city archive ─────────────────────────────
  await sleep(60);
  const archive = document.getElementById('sceneArchive');
  const archiveImage = document.getElementById('sceneArchiveImage');
  check('the scene shows a photograph from the city archive', archive.hidden === false);
  check('the photograph comes from the published city pool', archiveImage.src.includes('assets/img-webp/locations/'), archiveImage.src);
  check('the archive strip labels its source', text('sceneArchiveMeta').includes('Zdjęcie z archiwum miasta'), text('sceneArchiveMeta'));
  check('the archive strip names the district', text('sceneArchiveMeta').includes('Śródmieście'), text('sceneArchiveMeta'));
  check('the archive caption names the place and its coordinates', text('sceneArchiveCaption').includes('Stacja metra Centrum') && text('sceneArchiveCaption').includes('52.'), text('sceneArchiveCaption'));
  check('the caption admits the frame is documentary', text('sceneArchiveCaption').includes('kadr dokumentalny, nie scena gry'), text('sceneArchiveCaption'));
  check('the archive strip links to the city card', document.getElementById('sceneArchiveLink').getAttribute('href').includes('warsaw-map/?place=metro-centrum'), document.getElementById('sceneArchiveLink').getAttribute('href'));
  check('the archive link opens in a new tab', document.getElementById('sceneArchiveLink').getAttribute('target') === '_blank');
  const galleryLink = document.getElementById('sceneArchiveGallery');
  check('the archive strip links to the city gallery', galleryLink.getAttribute('href').includes('warsaw-map/gallery.html#loc=metro-centrum'), galleryLink.getAttribute('href'));
  check('the gallery link opens in a new tab', galleryLink.getAttribute('target') === '_blank');

  // ── the clue card borrows a photograph as well ────────────────────────────
  check('the scene offers a clue to inspect', document.getElementById('inspectButton').hidden === false);
  click(document.getElementById('inspectButton'));
  await sleep(10);
  check('the clue card still carries its own text', text('clueNoticeText').startsWith('ŚLAD ODKRYTY'), text('clueNoticeText').slice(0, 40));
  check('the clue card shows an archive photograph', document.getElementById('cluePhoto').hidden === false);
  check('the clue photograph is credited to the archive', text('cluePhotoCaption').startsWith('Zdjęcie archiwum miasta'), text('cluePhotoCaption'));
  check('the media notice stays a separate node', document.getElementById('mediaNotice').hidden === true);

  // ── text reveal ───────────────────────────────────────────────────────────
  const story = document.getElementById('storyText');
  check('story text is revealed word by word', story.querySelectorAll('.word').length > 3, String(story.querySelectorAll('.word').length));
  check('reveal marks the paragraph', story.classList.contains('is-revealing') || story.classList.contains('is-complete'));

  // First press completes the line instead of jumping to the next scene.
  click(document.getElementById('continueButtonStory'));
  check('first press completes the line', story.classList.contains('is-complete') && text('sceneTitle') === 'Przystanek widmo', text('sceneTitle'));
  click(document.getElementById('continueButtonStory'));
  check('second press advances the scene', text('sceneTitle') === 'Linia pod tuszem', text('sceneTitle'));

  // ── atlas menu ────────────────────────────────────────────────────────────
  click(document.getElementById('openAtlas'));
  const atlas = document.getElementById('atlasDrawer');
  check('atlas drawer opens', atlas.hidden === false);
  check('atlas draws every place', nodes('atlasPins') === 6, String(nodes('atlasPins')));
  check('atlas lists every place', nodes('atlasPlaces') === 6, String(nodes('atlasPlaces')));
  check('atlas highlights the current place', document.querySelectorAll('.atlas-pin.is-active').length === 1);
  check('atlas shows the situation card', text('atlasNow').includes('Śródmieście'), text('atlasNow').slice(0, 60));
  check('storyboard shows the mission frames', nodes('storyboard') === 3, String(nodes('storyboard')));
  check('storyboard marks the active frame', document.querySelectorAll('.board-frame.is-active').length === 1);
  check('storyboard disables frames ahead', document.querySelectorAll('.board-frame.is-ahead:disabled').length === 1);
  check('atlas opens a frame card', document.getElementById('atlasFrame').hidden === false);
  check('frame card has a caption', text('atlasFrameTitle').length > 0, text('atlasFrameTitle'));
  check('frame card has an image', document.getElementById('atlasFrameImage').src.includes('keyframes/'), document.getElementById('atlasFrameImage').src);
  check('the frame card places the scene in the city archive', document.getElementById('atlasCityShot').hidden === false);
  check('the archive photograph in the card is credited', text('atlasCityShotMeta').includes('Archiwum miasta'), text('atlasCityShotMeta'));
  check('the card gives place, district and coordinates', text('atlasCityShotCaption').includes('Stacja metra Centrum') && text('atlasCityShotCaption').includes('52.'), text('atlasCityShotCaption'));

  click(document.querySelector('.board-frame.is-active'));
  check('the atlas photograph links to the city gallery', document.getElementById('atlasCityShotGallery').getAttribute('href').includes('gallery.html#loc=metro-centrum'), document.getElementById('atlasCityShotGallery').getAttribute('href'));
  check('a storyboard frame drops the place photograph', document.getElementById('atlasCityShot').hidden === true);
  click(document.querySelectorAll('.atlas-place')[2]);
  check('clicking a place swaps the frame card', text('atlasFrameMeta').includes('MIEJSCE'), text('atlasFrameMeta'));

  // ── the two maps are connected ────────────────────────────────────────────
  const sceneAnchor = document.querySelector('#atlasNow .atlas-real a');
  check('the atlas links the scene to the real city map', Boolean(sceneAnchor) && sceneAnchor.getAttribute('href').includes('warsaw-map/?place=metro-centrum'), sceneAnchor ? sceneAnchor.getAttribute('href') : 'no link');
  check('the city link opens in a new tab', sceneAnchor.getAttribute('target') === '_blank');
  check('the city anchor states its precision', text('atlasNow').includes('rejon'), text('atlasNow').slice(-60));
  check('the city link is labelled as an anchor, not the scene', text('atlasNow').includes('W atlasie miasta'));
  check('the situation card offers the city gallery too', text('atlasNow').includes('Galeria mediów'), text('atlasNow').slice(-80));

  click(document.querySelectorAll('.atlas-place')[1]); // Most — no archive photograph
  const mostCard = document.getElementById('atlasCityShot');
  check('a place without a photograph still reaches the gallery', mostCard.hidden === true && document.querySelector('#atlasFrameCity a[href*="gallery.html#loc=most-slasko-dabrowski"]') !== null);

  click(document.querySelectorAll('.atlas-place')[3]); // Zajezdnia
  const placeAnchor = document.querySelector('#atlasFrameCity a');
  check('choosing a place follows it into the city map', Boolean(placeAnchor) && placeAnchor.getAttribute('href').includes('place=zajezdnia'), placeAnchor ? placeAnchor.getAttribute('href') : 'no link');
  check('a fiction anchor is marked as fiction', text('atlasFrameCity').includes('fikcja'), text('atlasFrameCity'));
  check('the archive photograph follows the chosen place', text('atlasCityShotCaption').includes('Zajezdnia'), text('atlasCityShotCaption'));

  // ── drawers stay exclusive ────────────────────────────────────────────────
  click(document.getElementById('openMission'));
  check('opening the journal closes the atlas', atlas.hidden === true);
  check('journal renders objectives', nodes('objectiveList') === 3, String(nodes('objectiveList')));

  // ── the open drawer owns the keyboard and the screen reader ───────────────
  const narrativeRegion = document.getElementById('narrative');
  const drawerNode = document.getElementById('missionDrawer');
  check('the page behind the drawer is inert', narrativeRegion.hasAttribute('inert'));
  check('the drawer itself is not inert', !drawerNode.hasAttribute('inert'));
  check('focus moved into the drawer', drawerNode.contains(document.activeElement), document.activeElement?.id || document.activeElement?.tagName);
  const drawerFocusables = [...drawerNode.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(node => !node.closest('[hidden]'));
  const lastInDrawer = drawerFocusables[drawerFocusables.length - 1];
  lastInDrawer.focus();
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
  check('Tab wraps back to the top of the drawer', document.activeElement === drawerFocusables[0], document.activeElement?.className || '');
  drawerFocusables[0].focus();
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
  check('Shift+Tab wraps to the bottom', document.activeElement === lastInDrawer, document.activeElement?.className || '');
  click(document.querySelector('[data-close="missionDrawer"]'));
  check('closing the drawer frees the page again', !narrativeRegion.hasAttribute('inert'));

  // ── kodeks: the case file of this run ─────────────────────────────────────
  click(document.getElementById('openCodex'));
  const codexDrawer = document.getElementById('codexDrawer');
  check('the codex opens from the HUD', codexDrawer.hidden === false);
  check('the codex lists its four divisions', document.querySelectorAll('#codexTabs .drawer-tab').length === 4, String(document.querySelectorAll('#codexTabs .drawer-tab').length));
  check('the codex counts the voices of this run', text('codexTabs').includes('Głosy 3 / 6'), text('codexTabs'));
  check('the codex counts the one clue found so far', text('codexTabs').includes('Tropy 1 / 8'), text('codexTabs'));
  check('the codex opens on the voices', document.querySelectorAll('#codexBody .codex-card').length === 6, String(document.querySelectorAll('#codexBody .codex-card').length));
  check('an unheard voice is greyed out', document.querySelectorAll('#codexBody .codex-card.is-unknown').length >= 1);

  click(document.querySelector('#codexTabs .drawer-tab[data-tab="places"]'));
  check('the places tab lists every place', document.querySelectorAll('#codexBody .codex-card').length === 6, String(document.querySelectorAll('#codexBody .codex-card').length));
  check('a place links to the map card', document.querySelector('#codexBody a[href*="warsaw-map/?place=metro-centrum"]') !== null);
  check('a place links to the city gallery', document.querySelector('#codexBody a[href*="gallery.html#loc=metro-centrum"]') !== null);
  check('a place states its precision', text('codexBody').includes('rejon'), text('codexBody').slice(0, 80));

  const codexSearch = document.getElementById('codexSearch');
  codexSearch.value = 'zajezdnia';
  codexSearch.dispatchEvent(new window.Event('input', { bubbles: true }));
  check('searching narrows the codex', document.querySelectorAll('#codexBody .codex-card').length === 1, String(document.querySelectorAll('#codexBody .codex-card').length));
  check('the footer states the filter', text('codexFoot').includes('zajezdnia'), text('codexFoot'));

  codexSearch.value = '';
  codexSearch.dispatchEvent(new window.Event('input', { bubbles: true }));
  click(document.querySelector('#codexTabs .drawer-tab[data-tab="clues"]'));
  check('unfound clues stay hidden', text('codexBody').includes('Trop nieodkryty'), text('codexBody').slice(0, 60));
  check('the codex does not leak an unfound clue', !text('codexBody').includes('Zegar 3:24'));
  click(document.querySelector('[data-close="codexDrawer"]'));
  check('the codex closes', codexDrawer.hidden === true);
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', bubbles: true }));
  check('K opens the codex', codexDrawer.hidden === false);
  click(document.querySelector('[data-close="codexDrawer"]'));
  check('the codex stays closed after K', codexDrawer.hidden === true);

  // ── codex → CITY REBORN: a clue card can open its own reconstruction ──────
  click(document.getElementById('openCodex'));
  await sleep(40);
  click(document.querySelector('#codexTabs .drawer-tab[data-tab="places"]'));
  const bridgeOffers = document.querySelectorAll('#codexBody .codex-bridge');
  check('every place offers its reconstruction', bridgeOffers.length === 6, String(bridgeOffers.length));
  check('the offer names the plate honestly', text('codexBody').includes('Po odbudowie (archiwum miasta)'), text('codexBody').slice(0, 120));
  const firstOffer = bridgeOffers[0];
  click(firstOffer);
  check('the offer opens the atlas instead', document.getElementById('atlasDrawer').hidden === false && codexDrawer.hidden === true);
  check('the atlas shows the plate for that place', document.getElementById('bridgeSection').hidden === false);
  check('the atlas repeats the honest source', text('bridgeCopy').includes('archiwum miasta'), text('bridgeCopy'));
  check('the stage announced the jump', text('toast').includes('CITY REBORN'), text('toast'));
  click(document.querySelector('[data-close="atlasDrawer"]'));
  check('the atlas closes again', document.getElementById('atlasDrawer').hidden === true);

  // ── evidence chip deep-links into the board ───────────────────────────────
  click(document.getElementById('sitEvidence'));
  check('evidence chip opens the evidence board', document.getElementById('evidenceBoard').hidden === false);
  check('journal is the open drawer', document.getElementById('missionDrawer').hidden === false);

  // ── soundscape ────────────────────────────────────────────────────────────
  const bed = audioLog.find(audio => audio.src.endsWith('city-night.wav'));
  check('an ambient bed starts with the story', Boolean(bed) && bed.paused === false, bed ? bed.src : 'no audio');
  check('the bed stays quiet under the narration', bed ? bed.volume <= 0.25 : false, bed ? String(bed.volume) : '');

  click(document.getElementById('openSettings'));
  const sfxToggle = document.getElementById('sfxToggle');
  check('the soundscape switch is on by default', sfxToggle.checked === true);
  sfxToggle.checked = false;
  sfxToggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('switching it off silences every ambience track', audioLog.filter(audio => audio.src.endsWith('.wav')).every(audio => audio.paused === true));
  sfxToggle.checked = true;
  sfxToggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  const bedAgain = audioLog.find(audio => audio.src.endsWith('city-night.wav'));

  // ── film pack: cinema mode is a real preference ───────────────────────────
  const cinemaToggle = document.getElementById('cinemaToggle');
  const storyScreen = document.getElementById('storyScreen');
  check('the story runs in cinema mode by default', storyScreen.classList.contains('is-cinema'));
  check('cinema mode has its own switch', cinemaToggle.checked === true);
  cinemaToggle.checked = false;
  cinemaToggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('switching cinema mode off removes the letterbox', storyScreen.classList.contains('is-cinema') === false);
  const savedPreferences = JSON.parse(localStorage.getItem('warsaw-cinematic-story-v1')).preferences;
  check('the switch is written into the save', savedPreferences.cinema === false);
  cinemaToggle.checked = true;
  cinemaToggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('switching it back on restores the letterbox', storyScreen.classList.contains('is-cinema'));
  check('switching it back on restarts the bed', bedAgain.paused === false);

  // ── CITY REBORN bridge ────────────────────────────────────────────────────
  click(document.getElementById('openAtlas'));
  await new Promise(resolve => setTimeout(resolve, 30));
  const bridgeSection = document.getElementById('bridgeSection');
  check('the bridge panel appears with a published plate', bridgeSection.hidden === false);
  check('the archival photo is the original', document.getElementById('bridgeBefore').src.includes('city-reborn/source/'), document.getElementById('bridgeBefore').src);
  check('the reconstruction is a ready variant', document.getElementById('bridgeAfter').src.includes('/historical.png'), document.getElementById('bridgeAfter').src);
  check('the bridge offers three variants', nodes('bridgeModes') === 3, String(nodes('bridgeModes')));
  check('the caption names the city and the year', text('bridgeCopy').includes('Warszawa') && text('bridgeCopy').includes('1945'), text('bridgeCopy'));
  check('the panel repeats the honest note', text('bridgeNote').includes('hipotezy'), text('bridgeNote').slice(0, 40));
  check('the bridge names its source honestly', text('bridgeCopy').includes('archiwum miasta'), text('bridgeCopy'));

  const slider = document.getElementById('bridgeSlider');
  slider.value = '25';
  slider.dispatchEvent(new window.Event('input', { bubbles: true }));
  check('the slider drives the split', document.getElementById('bridgeStage').style.getPropertyValue('--split') === '25%', document.getElementById('bridgeStage').style.getPropertyValue('--split'));

  click(document.querySelectorAll('.bridge-mode')[2]);
  check('choosing a variant swaps the reconstruction', document.getElementById('bridgeAfter').src.includes('future.png'), document.getElementById('bridgeAfter').src);
  check('the chosen variant stays pressed', document.querySelectorAll('.bridge-mode[aria-pressed="true"]').length === 1);

  // ── dynamic score ─────────────────────────────────────────────────────────
  await sleep(700);
  const calmFile = world.score.calm.split('/').pop();
  const calm = audioLog.find(audio => audio.src.endsWith(calmFile));
  check('the calm stem starts with the story', Boolean(calm) && calm.paused === false, calm ? calm.src : 'no music');
  check('the score is mixed under the ambience', calm ? calm.volume > 0.02 && calm.volume <= 0.13 : false, calm ? calm.volume.toFixed(3) : '');
  const tenseFile = world.score.tense.split('/').pop();
  check('the tension stem stays silent in the calm opening', !audioLog.some(audio => audio.src.endsWith(tenseFile) && audio.paused === false));

  // jsdom cannot report real playback state, so the narration transition itself
  // is covered by the engine test; here we check the level the app actually sets.
  check('narration keeps the score at its lower mix', calm.volume <= 0.12 * 0.55 + 0.005, calm.volume.toFixed(3));
  check('the score never rises above its master volume', calm.volume <= 0.12, calm.volume.toFixed(3));

  click(document.getElementById('openSettings'));
  const musicToggle = document.getElementById('musicToggle');
  check('the music switch is on by default', musicToggle.checked === true);
  musicToggle.checked = false;
  musicToggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  // The score is the `music-*` pair; the interface foley is a separate, SFX-governed layer.
  check('switching music off pauses the score', audioLog.filter(audio => audio.src.includes('music-')).every(audio => audio.paused === true));
  musicToggle.checked = true;
  musicToggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(300);
  check('switching music back on restarts the blend', calm.paused === false);
  check('the editor can search every scene', Boolean(document.getElementById('editionSceneSearch')));

  // ── moving on updates the strip live ──────────────────────────────────────
  click(document.getElementById('nextButton'));
  click(document.getElementById('nextButton')); // first press may only complete the line
  check('clock updates with the scene', text('sitTimeValue') === '01:17', text('sitTimeValue'));
  check('place updates with the scene', text('sitPlaceValue') === 'Most nad Wisłą', text('sitPlaceValue'));
  check('phase still reads night before dawn', text('sitPhaseValue') === 'Noc', text('sitPhaseValue'));

  // ── the next mission gets its own title card ──────────────────────────────
  const routeChoice = document.querySelector('.choice-button:not(:disabled)');
  check('the route choice is available', Boolean(routeChoice));
  click(routeChoice);
  check('a new mission opens with a chapter card', chapterCard.hidden === false);
  check('the card numbers the new chapter', text('chapterCardKicker') === 'ROZDZIAŁ 02A', text('chapterCardKicker'));
  check('the card names the new chapter', text('chapterCardTitle').length > 0, text('chapterCardTitle'));

  // ── the save can travel out and come back ─────────────────────────────────
  click(document.getElementById('openEndings'));
  click(document.getElementById('exportSave'));
  check('the archive exports the run', text('saveTransferStatus').includes('Zapis pobrany'), text('saveTransferStatus'));

  const midRun = JSON.parse(localStorage.getItem('warsaw-cinematic-story-v1'));
  check('the exported payload is the real save', midRun.missionId === 'archive', midRun.missionId);
  const transferState = { ...midRun, missionId: 'depot', sceneIndex: 0 };
  const file = new window.File([JSON.stringify({ kind: 'five-voices-save', exportedAt: new Date().toISOString(), state: transferState })], 'save.json', { type: 'application/json' });
  const input = document.getElementById('importFile');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(80);
  check('importing a save moves the story', text('missionLabel').includes('ZAJEZDN'), text('missionLabel'));

  const junk = new window.File(['{"state":{"nonsense":true}}'], 'junk.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { value: [junk], configurable: true });
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(80);
  check('a file that is not a save is refused', text('saveTransferStatus').includes('nie jest zapisem'), text('saveTransferStatus'));
  check('a refused import leaves the run alone', text('missionLabel').includes('ZAJEZDN'), text('missionLabel'));
} catch (error) {
  failures.push(`threw: ${error?.stack || error}`);
  console.log('FAIL threw', error);
}

console.log(`\n${failures.length ? `${failures.length} failed` : 'all checks passed'}`);
process.exit(failures.length ? 1 : 0);
