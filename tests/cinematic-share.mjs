// Integration check for shared runs: a ?mission=&scene=&ending= link, the card
// that invites the player in, the ending-card download and the "copy link"
// button. Boots the real app.js in jsdom, like tests/cinematic-ui.mjs.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/?mission=dawn&scene=dawn-choice&ending=archive-record', pretendToBeVisual: true });
const { window } = dom;

globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.File = window.File;
globalThis.FileReader = window.FileReader;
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

window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};

globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};
const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';

try {
  await import('../cinematic/js/app.js');

  // ── the link arrives as an invitation, not as a save ─────────────────────
  const card = document.getElementById('introLink');
  check('a shared link opens its own card', card.hidden === false);
  check('the card names the borrowed ending', text('introLinkText').includes('rejestr Haliny ujawniony'), text('introLinkText').slice(0, 80));
  check('the card names the mission it came by', text('introLinkText').includes('Ulica Pięciu Głosów'), text('introLinkText').slice(0, 120));
  check('the card quotes the link parameters back', text('introLinkText').includes('archive-record') && text('introLinkText').includes('dawn-choice'));
  check('the link does not overwrite a save on its own', localStorage.getItem('warsaw-cinematic-story-v1') === null);
  check('the local run is still fresh', text('endingsCount') === '0 / 4');

  // ── replaying the route lands on the finale it names ─────────────────────
  click(document.getElementById('linkReplayButton'));
  check('replay hides the invitation', card.hidden === true);
  check('replay opens the finale', text('sceneTitle') === 'Co zostawimy po sobie?', text('sceneTitle'));
  const save = JSON.parse(localStorage.getItem('warsaw-cinematic-story-v1'));
  check('replay marks the run as borrowed', save.flags.run_preview === 'archive-record', String(save.flags.run_preview));
  check('replay seeds the evidence the route needs', save.flags.route === 'archive' && save.flags.future_date === true && save.flags.archive_evidence === 'map');
  check('replay seeds the trust the route needs', save.relationships.halina >= 2, String(save.relationships.halina));
  check('the borrowed route keeps its past missions', ['prologue', 'archive', 'cipher'].every(id => save.completedMissions.includes(id)), save.completedMissions.join(','));
  check('the borrowed route does not claim the branch it skipped', save.completedMissions.includes('depot') === false, save.completedMissions.join(','));
  check('the borrowed route is unlocked in the map', save.unlockedMissions.includes('dawn'));

  const buttons = [...document.querySelectorAll('#choiceList .choice-button')];
  check('the finale offers its four decisions', buttons.length === 4, String(buttons.length));
  check('the archive ending is playable from its own link', buttons.some(button => !button.disabled && button.textContent.includes('Ujawnić archiwalny oryginał')));
  check('the shared map ending is playable too', buttons.some(button => !button.disabled && button.textContent.includes('Opublikować mapę')));
  check('the depot ending stays locked on an archive route', buttons.some(button => button.disabled && button.textContent.includes('księgę dziadka')));

  // ── the ending card downloads, and says so honestly when it cannot ───────
  const archiveButton = buttons.find(button => !button.disabled && button.textContent.includes('Ujawnić archiwalny oryginał'));
  click(archiveButton);
  check('the borrowed route can reach its finale', text('endingSummary').includes('archiwum'), text('endingSummary').slice(0, 60));
  const download = document.getElementById('endingCardButton');
  check('the finale offers the ending card', Boolean(download) && document.getElementById('endingActions').hidden === false);
  click(download);
  const cardToast = text('toast');
  check('the download either saves the card or says why it cannot', /Karta zakończenia zapisana|nie pozwoliła zapisać karty/.test(cardToast), cardToast);
  check('a saved card names the ending it belongs to', !cardToast.includes('zapisana') || cardToast.includes('five-voices-archive-record-ending-card.png'), cardToast);

  // ── copying a link never invents a mission ───────────────────────────────
  const finished = JSON.parse(localStorage.getItem('warsaw-cinematic-story-v1'));
  check('the borrowed run records the decision it played', finished.flags.final_choice === 'archive-record', String(finished.flags.final_choice));
  check('the borrowed run keeps the preview mark after finishing', finished.flags.run_preview === 'archive-record', String(finished.flags.run_preview));
  click(document.getElementById('shareRunButton'));
  await sleep(20);
  check('the share button leaves a usable link behind', text('toast').includes('mission=dawn'), text('toast'));
  check('the shared link carries the ending in play', text('toast').includes('scene=dawn-choice'), text('toast'));

  check('the played ending joins the local archive', text('endingsCount') === '1 / 4', text('endingsCount'));
} catch (error) {
  failures.push(`threw ${error?.stack || error}`);
  console.log(`FAIL threw ${error?.stack || error}`);
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all share checks passed');
process.exit(0);
