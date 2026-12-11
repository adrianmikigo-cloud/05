// Interface foley: the sound of touching the film.
//
// Four recordings (133 kB in total) give the interface a body: a drawer sliding, a page
// turning in the journal, a pencil when a deduction lands, wet footsteps when a mission
// starts. The rules matter more than the sounds — one switch, no machine-gunning, no
// guessing — so the engine is exercised with an injected clock and an injected audio
// factory, and the wiring is checked in jsdom.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { UI_CUES, CUE_MEANING, cueFor, knownActions, UiSoundEngine } from '../cinematic/js/engines/ui-sound-engine.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

// ── the cue table ──────────────────────────────────────────────────────────
check('four cues are mapped', Object.keys(UI_CUES).length === 4, Object.keys(UI_CUES).join(', '));
check('every cue is documented', Object.keys(UI_CUES).every(action => CUE_MEANING[action]), JSON.stringify(CUE_MEANING));
check('a known action resolves to its file', cueFor('drawer') === 'door-slide.mp3' && cueFor('pencil') === 'pencil-scratch.mp3');
check('an unknown action is silent, not guessed', cueFor('explosion') === null && cueFor('__proto__') === null, String(cueFor('__proto__')));
check('the list of actions is stable', knownActions().join(',') === 'drawer,paper,pencil,steps', knownActions().join(','));

// ── the files are real and small ───────────────────────────────────────────
for (const [action, file] of Object.entries(UI_CUES)) {
  const full = path.join('assets', 'audio', 'sfx', file);
  const exists = fs.existsSync(full);
  const size = exists ? fs.statSync(full).size : 0;
  check(`the ${action} cue exists`, exists, full);
  check(`the ${action} cue is small enough to ship`, size > 1000 && size < 100 * 1024, `${Math.round(size / 1024)} kB`);
}

// ── the engine, with a fake clock and fake elements ────────────────────────
function harness({ gap = 140 } = {}) {
  let clock = 0;
  const created = [];
  const engine = new UiSoundEngine({
    createAudio: src => {
      const audio = { src, volume: 1, currentTime: 5, preload: '', paused: true, playedTimes: 0,
        play() { this.playedTimes += 1; this.paused = false; return Promise.resolve(); },
        pause() { this.paused = true; } };
      created.push(audio);
      return audio;
    },
    gap,
    now: () => clock,
  });
  return { engine, created, advance: ms => { clock += ms; } };
}

{
  const { engine, created, advance } = harness();
  const first = engine.play('drawer');
  check('a known action plays', first.played === true && first.reason === 'ok', JSON.stringify(first));
  check('one audio element is created per cue', created.length === 1 && created[0].src === 'door-slide.mp3', String(created.length));
  check('the element is rewound before playing', created[0].currentTime === 0);
  check('the volume comes from the engine', created[0].volume === engine.volume);

  const second = engine.play('drawer');
  check('the same cue inside the gap is dropped', second.played === false && second.reason === 'throttled', JSON.stringify(second));
  check('a dropped cue does not create an element', created.length === 1);

  const other = engine.play('paper');
  check('a different cue is not blocked by the first', other.played === true, JSON.stringify(other));

  advance(139);
  check('still inside the gap after 139 ms', engine.play('drawer').played === false);
  advance(2);
  check('after the gap the cue plays again', engine.play('drawer').played === true);

  const before = created.length;
  engine.play('pencil');
  engine.play('pencil');
  engine.play('pencil');
  check('repeated cues reuse one element', created.length === before + 1, `${before} → ${created.length}`);

  const unknown = engine.play('nope');
  check('an unknown action is a no-play', unknown.played === false && unknown.reason === 'unknown' && unknown.cue === null, JSON.stringify(unknown));

  engine.setEnabled(false);
  const muted = engine.play('steps');
  check('the switch silences the foley', muted.played === false && muted.reason === 'disabled', JSON.stringify(muted));
  check('silencing pauses what is already loaded', created.every(audio => audio.paused === true));

  engine.setEnabled(true);
  advance(500);
  check('and turning it back on works', engine.play('steps').played === true);

  const blocked = new UiSoundEngine({ createAudio: () => { throw new Error('no audio'); }, now: () => 0 });
  check('a broken element never throws', blocked.play('drawer').played === false);
}

// ── the page wires it to real interactions ────────────────────────────────
const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
check('the setting mentions the new sounds', /szuflada, kartka i ołówek/.test(html));
check('the app imports the engine', fs.readFileSync(path.join('cinematic/js/app.js'), 'utf8').includes("ui-sound-engine.js"));
check('the page ships a versioned script', /js\/app\.js\?v=\d+/.test(html), (html.match(/js\/app\.js\?v=\d+/) || [''])[0]);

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
// jsdom's `paused` is read-only: the stubs count calls instead of mutating state.
window.HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); };
window.HTMLMediaElement.prototype.pause = function pause() {};

const cues = [];
globalThis.Audio = class {
  constructor(src = '') {
    this.src = src;
    this.paused = true;
    this.volume = 1;
    this.loop = false;
    this.preload = '';
    this.currentTime = 0;
  }
  play() {
    if (/door-slide|paper-turn|pencil-scratch|footsteps-wet/.test(this.src)) cues.push(this.src.split('/').pop());
    return Promise.resolve();
  }
  pause() {}
};
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const count = name => cues.filter(cue => cue === name).length;

try {
  await import('../cinematic/js/app.js');
  click(document.getElementById('startButton'));
  await sleep(20);
  check('starting the run plays footsteps', count('footsteps-wet.mp3') >= 1, cues.join(','));

  click(document.getElementById('openMission'));
  await sleep(200);
  check('opening the journal slides a drawer', count('door-slide.mp3') >= 1, cues.join(','));

  const beforeTab = count('paper-turn.mp3');
  click(document.getElementById('evidenceTab'));
  await sleep(200);
  check('switching to the evidence board turns a page', count('paper-turn.mp3') > beforeTab, `${beforeTab} → ${count('paper-turn.mp3')}`);

  // switching the SFX preference off must silence the foley, not just the ambience
  const toggle = document.getElementById('sfxToggle');
  click(document.getElementById('openSettings'));
  toggle.checked = false;
  toggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  const beforeMute = cues.length;
  click(document.getElementById('openAtlas'));
  await sleep(200);
  check('with sounds off the interface stays silent', cues.length === beforeMute, `${beforeMute} → ${cues.length}`);

  toggle.checked = true;
  toggle.dispatchEvent(new window.Event('change', { bubbles: true }));
  const beforeOn = cues.length;
  click(document.getElementById('openCodex'));
  await sleep(200);
  check('and with sounds on the drawer is back', cues.length > beforeOn, `${beforeOn} → ${cues.length}`);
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
console.log('all foley checks passed');
process.exit(0);
