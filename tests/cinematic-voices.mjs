// Głosy postaci: druga warstwa dźwięku po narratorze.
//
// Scena ma jedno nagranie narratora i — jeśli postać coś mówi — jedno nagranie kwestii.
// Ten test pilnuje trzech rzeczy, które psują się cicho: mapy runtime zgodnej z cast.json,
// decyzji o ciszy (wyłączona narracja, brak nagrania, nieobsadzona postać) i tego, że
// przycisk „Usłysz kwestię" odtwarza dokładnie ten plik, który jest pokazany na ekranie.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import {
  DIALOGUE_CAST,
  resolveDialogueAudio,
  dialogueFile,
  dialogueKey,
  DIALOGUE_REASON,
} from '../cinematic/js/engines/narration-engine.js';
import { world } from '../cinematic/js/data.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

const cast = JSON.parse(fs.readFileSync('cinematic/voice/cast.json', 'utf8'));
const scenes = Object.values(world.missions).flatMap(mission => mission.scenes);
const sceneById = new Map(scenes.map(scene => [scene.id, scene]));
const speaking = scenes.filter(scene => scene.dialogue);

// ── mapa runtime ↔ cast.json ───────────────────────────────────────────────
check('każdy mówiący bohater ma rolę w runtime', [...new Set(speaking.map(s => s.dialogue.speaker))].every(speaker => DIALOGUE_CAST[speaker]));
// Every line a scene can actually show has a recording — base line and every variant, each
// under its own speaker (a variant may belong to Halina or Kuba inside Zosia's scene).
const unrecorded = [];
for (const scene of scenes) {
  const dialogue = scene.dialogue;
  if (!dialogue) continue;
  const lines = [
    [dialogue.speaker, scene.id, 0],
    ...(dialogue.variants || []).map((variant, i) => [variant.speaker || dialogue.speaker, scene.id, i + 1]),
  ];
  for (const [speaker, id, variantIndex] of lines) {
    if (!DIALOGUE_CAST[speaker]) continue;
    if (!dialogueFile(speaker, id, variantIndex)) unrecorded.push(`${speaker} ${dialogueKey(id, variantIndex)}`);
  }
}
check('all lines of the season are recorded', unrecorded.length === 0, unrecorded.join(', '));
for (const [speaker, entry] of Object.entries(DIALOGUE_CAST)) {
  const role = cast.roles.find(item => item.speaker === speaker);
  check(`${speaker} ma rolę w cast.json`, Boolean(role), speaker);
  check(`${speaker} gra tego samego aktora w obu plikach`, role?.assigned === entry.actor, `${role?.assigned} / ${entry.actor}`);
  const produced = cast.productions?.[entry.role]?.files || {};
  const same = Object.keys(produced).sort().join(',') === Object.keys(entry.files).sort().join(',');
  check(`${speaker}: produkcja i runtime mapują te same linie`, same, `${Object.keys(produced).length} vs ${Object.keys(entry.files).length}`);
  for (const [key, file] of Object.entries(entry.files)) {
    check(`${speaker}/${key}: plik istnieje`, fs.existsSync(path.join('assets/audio/dialogue', file)), file);
    check(`${speaker}/${key}: klip ma sensowny rozmiar`, (() => {
      const p = path.join('assets/audio/dialogue', file);
      if (!fs.existsSync(p)) return false;
      const size = fs.statSync(p).size;
      return size > 3000 && size < 1024 * 1024;
    })(), file);
  }
}
const dialogueOnDisk = fs.readdirSync('assets/audio/dialogue').filter(name => name.endsWith('.mp3'));
const mapped = Object.values(DIALOGUE_CAST).flatMap(entry => Object.values(entry.files));
check('żadna kwestia na dysku nie jest sierotą', dialogueOnDisk.every(name => mapped.includes(name)), dialogueOnDisk.filter(n => !mapped.includes(n)).join(', '));

// ── wariant może należeć do innej postaci ──────────────────────────────────
// W finale Halina i Kuba mówią wewnątrz sceny Zosi. Jeśli wariant ma didaskalia z innym
// imieniem, musi mieć własnego speakera — inaczej Zosia czytałaby cudze zdanie.
const named = { Halina: 'HALINA', Kuba: 'KUBA', Antek: 'ANTEK', Zosia: 'ZOSIA' };
for (const scene of scenes) {
  for (const [i, variant] of (scene.dialogue?.variants || []).entries()) {
    const leading = Object.keys(named).find(name => variant.text.startsWith(`${name} `));
    if (!leading) continue;
    check(`${scene.id}#v${i + 1} mówi ${leading}, nie ${scene.dialogue.speaker}`, variant.speaker === named[leading], `${variant.speaker}`);
  }
}
check('Halina ma własne nagranie w scenie Zosi', dialogueFile('HALINA', 'dawn-1', 3) === 'halina-dawn-1-v3.mp3', String(dialogueFile('HALINA', 'dawn-1', 3)));
check('Kuba ma własne nagranie w scenie Zosi', dialogueFile('KUBA', 'dawn-1', 4) === 'kuba-dawn-1-v4.mp3', String(dialogueFile('KUBA', 'dawn-1', 4)));
check('Zosia nie czyta kwestii Haliny', dialogueFile('ZOSIA', 'dawn-1', 3) === null);
const halinaSaid = resolveDialogueAudio({ preference: 'ai', speaker: 'HALINA', sceneId: 'dawn-1', variantIndex: 3 });
check('wariant rozwiązywany jest na głos Haliny', halinaSaid.kind === 'dialogue' && halinaSaid.actor === 'voice-14', JSON.stringify(halinaSaid));

// ── klucz linii i warianty ─────────────────────────────────────────────────
check('klucz bez wariantu to scena', dialogueKey('dawn-1') === 'dawn-1');
check('wariant ma własny klucz', dialogueKey('dawn-1', 2) === 'dawn-1#v2');
check('wariant bez nagrania nie udaje nagrania', dialogueFile('ZOSIA', 'intro-2', 3) === null, String(dialogueFile('ZOSIA', 'intro-2', 3)));

// ── macierz decyzji ────────────────────────────────────────────────────────
const spoken = resolveDialogueAudio({ preference: 'ai', speaker: 'ZOSIA', sceneId: 'intro-2' });
check('nagrana kwestia gra', spoken.kind === 'dialogue' && spoken.file === 'zosia-intro-2.mp3' && spoken.reason === 'dialogue-clip', JSON.stringify(spoken));
check('kwestia zna swojego aktora', spoken.actor === 'voice-13');
check('wyłączona narracja wyłącza też postacie', resolveDialogueAudio({ preference: 'off', speaker: 'ZOSIA', sceneId: 'intro-2' }).reason === 'preference-off');
check('brak nagrania to cisza z powodem', resolveDialogueAudio({ preference: 'ai', speaker: 'ANTEK', sceneId: 'cipher-1' }).reason === 'no-clip');
check('nieobsadzona postać to cisza z powodem', resolveDialogueAudio({ preference: 'ai', speaker: 'MILA', sceneId: 'intro-1' }).reason === 'uncast');
check('scena bez dialogu nie ma kwestii', resolveDialogueAudio({ preference: 'ai', speaker: '', sceneId: 'intro-1' }).reason === 'no-dialogue');
check('każdy powód ma zdanie po polsku', Object.keys(DIALOGUE_REASON).every(key => DIALOGUE_REASON[key].length > 3));
check('każdy powód jest używany przez logikę', ['preference-off', 'no-clip', 'uncast', 'no-dialogue', 'dialogue-clip'].every(key => key in DIALOGUE_REASON));

// ── scena z kwestią jest naprawdę w grze ───────────────────────────────────
const introSecond = sceneById.get('intro-2');
check('scena intro-2 ma kwestię Zosi', introSecond?.dialogue?.speaker === 'ZOSIA');
check('narrator ma nagranie tej samej sceny', fs.existsSync('assets/audio/narration/scene-02-intro-2.mp3'));

// ── strona ─────────────────────────────────────────────────────────────────
const html = fs.readFileSync('cinematic/index.html', 'utf8');
check('strona ma osobny element na kwestię', /id="dialogueAudio"/.test(html));
check('strona ma przycisk odsłuchania kwestii', /id="dialoguePlay"/.test(html));
const css = fs.readFileSync('cinematic/cinematic.css', 'utf8');
check('przycisk ma widoczny styl', css.includes('.dialogue-play'));
check('przycisk nie wycieka do druku', fs.readFileSync('cinematic/print.css', 'utf8').includes('.dialogue-play'));

// ── koniec do końca ────────────────────────────────────────────────────────
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/', pretendToBeVisual: true });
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
globalThis.Image = class {
  constructor() { this.complete = false; this.naturalWidth = 0; }
  set src(value) { this._src = value; }
  get src() { return this._src; }
};
window.HTMLMediaElement.prototype.load = function load() {};
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};

const narrationPlays = [];
const dialoguePlays = [];
const playImpl = function play() {
  this.paused = false;
  const url = this.src || '';
  if (this.id === 'narrationAudio') narrationPlays.push(url);
  if (this.id === 'dialogueAudio') dialoguePlays.push(url);
  return Promise.resolve();
};
window.HTMLMediaElement.prototype.play = playImpl;
Object.defineProperty(window.HTMLMediaElement.prototype, 'paused', {
  configurable: true,
  get() { return this._paused ?? true; },
  set(value) { this._paused = value; },
});

const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const visible = id => document.getElementById(id).hidden === false;

try {
  await import('../cinematic/js/app.js');
  click(document.getElementById('startButton'));
  await sleep(60);

  // Scena 1 nie ma dialogu — przycisk musi być ukryty, nie „pusty".
  check('scena bez kwestii nie pokazuje przycisku', document.getElementById('dialoguePlay').hidden === true);

  // First press finishes the reveal, second one moves to the scene with the line.
  click(document.getElementById('continueButtonStory'));
  await sleep(20);
  click(document.getElementById('continueButtonStory'));
  await sleep(80);
  check('scena z kwestią pokazuje przycisk', visible('dialoguePlay'), document.getElementById('dialoguePlay').outerHTML.slice(0, 90));

  click(document.getElementById('dialoguePlay'));
  await sleep(40);
  check('przycisk odtwarza kwestię tej sceny', dialoguePlays.some(url => url.endsWith('assets/audio/dialogue/zosia-intro-2.mp3')), dialoguePlays.join(' '));
  check('przycisk nie odtwarza narracji', dialoguePlays.every(url => !url.includes('/narration/')), dialoguePlays.join(' '));
  check('stan przycisku mówi, że gra', document.getElementById('dialoguePlay').getAttribute('aria-pressed') === 'true');

  // Narrator kończy → postać odpowiada.
  dialoguePlays.length = 0;
  document.getElementById('narrationAudio').dispatchEvent(new window.Event('ended'));
  await sleep(40);
  check('po narracji odzywa się postać', dialoguePlays.length === 1 && dialoguePlays[0].endsWith('zosia-intro-2.mp3'), dialoguePlays.join(' '));

  // Wyłączona narracja wyłącza obie warstwy — cisza jest decyzją, nie awarią.
  const select = document.getElementById('narrationSelect');
  select.value = 'off';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(80);
  check('przy wyłączonej narracji przycisk znika', document.getElementById('dialoguePlay').hidden === true);
  dialoguePlays.length = 0;
  document.getElementById('narrationAudio').dispatchEvent(new window.Event('ended'));
  await sleep(30);
  check('i nic się nie odzywa', dialoguePlays.length === 0, dialoguePlays.join(' '));

  // Powrót do lektora przywraca kwestię bez przeładowania strony.
  select.value = 'ai';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(80);
  check('powrót do lektora przywraca przycisk', visible('dialoguePlay'));
} catch (error) {
  failures.push(`the app threw: ${error?.stack || error}`);
  console.log(`FAIL the app threw: ${error?.stack || error}`);
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all dialogue checks passed');
process.exit(0);
