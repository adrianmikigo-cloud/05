// Dostępność sprawdzana naprawdę, nie z pamięci.
//
// Dotąd testy filmu pilnowały pojedynczych rzeczy, które ktoś wcześniej zapisał: skip-link,
// `aria-live` na tekście sceny, etykiety przycisków. Ten test puszcza na żywy DOM reguły
// WCAG 2.1 A/AA (axe-core) w czterech stanach gry: intro, scena, szuflada misji
// i ustawienia. To ta sama strona, którą serwuje Pages, tylko bez przeglądarki.
//
// Świadome ograniczenie: `color-contrast` jest wyłączony, bo jsdom nie liczy układu ani
// kolorów — axe potrzebuje realnego renderingu. Kontrast pilnuje osobny, wąski test palety
// (tests/cinematic-a11y.mjs), a nie ten plik udający, że widzi.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

let axePath = null;
try {
  axePath = require.resolve('axe-core/axe.min.js', { paths: [process.cwd(), '/tmp/deps'] });
} catch {
  axePath = null;
}
if (!axePath) {
  console.log('FAIL axe-core is not installed — run: npm install --no-save axe-core@4');
  process.exit(1);
}
const axeSource = fs.readFileSync(axePath, 'utf8');
// axe.min.js sits in the package root, next to its package.json
let axeVersion = 'unknown';
for (let dir = path.dirname(axePath); dir !== path.dirname(dir); dir = path.dirname(dir)) {
  const candidate = path.join(dir, 'package.json');
  if (!fs.existsSync(candidate)) continue;
  const meta = JSON.parse(fs.readFileSync(candidate, 'utf8'));
  if (meta.name === 'axe-core') { axeVersion = meta.version; break; }
}
check('axe-core is available', Boolean(axeSource), axeVersion);

const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/', pretendToBeVisual: true, runScripts: 'outside-only' });
const { window } = dom;
Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  HTMLElement: window.HTMLElement,
  Element: window.Element,
  Node: window.Node,
  location: window.location,
  history: window.history,
});
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.Image = class {
  constructor() { this.complete = false; this.naturalWidth = 0; }
  set src(value) { this._src = value; }
  get src() { return this._src; }
};
window.HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); };
window.HTMLMediaElement.prototype.pause = function pause() {};
window.HTMLMediaElement.prototype.load = function load() {};
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

window.eval(axeSource);
check('axe is injected into the page', typeof window.axe?.run === 'function', String(window.axe?.version));

const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const SEVERITY = { critical: 3, serious: 2, moderate: 1 };
const results = [];

async function scan(label, context) {
  const outcome = await window.axe.run(context || window.document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: {
      // jsdom has no layout: axe would report every contrast check as "incomplete" and
      // every hidden-by-size heuristic as a violation. Those are separate tests.
      'color-contrast': { enabled: false },
    },
  });
  const violations = outcome.violations.filter(v => SEVERITY[v.impact] >= 1);
  results.push({ label, violations, passes: outcome.passes.length });
  for (const violation of violations) {
    const targets = violation.nodes.slice(0, 3).map(node => node.target.join(' ')).join(' | ');
    console.log(`  ${violation.impact.padEnd(8)} ${violation.id} (${violation.nodes.length}) — ${targets}`);
  }
  return violations;
}

const describe = violations => violations
  .map(violation => `${violation.id}: ${violation.nodes.slice(0, 2).map(node => node.target.join(' ')).join(', ')}`)
  .join(' / ');

try {
  await import('../cinematic/js/app.js');
  await sleep(60);

  const intro = await scan('ekran startowy');
  check('ekran startowy nie ma naruszeń WCAG', intro.length === 0, describe(intro));

  click(window.document.getElementById('startButton'));
  await sleep(80);
  const story = await scan('scena');
  check('scena nie ma naruszeń WCAG', story.length === 0, describe(story));

  click(window.document.getElementById('openMission'));
  await sleep(40);
  const mission = await scan('szuflada misji');
  check('szuflada misji nie ma naruszeń WCAG', mission.length === 0, describe(mission));
  click(window.document.getElementById('drawerBackdrop'));
  await sleep(20);

  click(window.document.getElementById('openSettings'));
  await sleep(40);
  const settings = await scan('ustawienia');
  check('ustawienia nie mają naruszeń WCAG', settings.length === 0, describe(settings));
  click(window.document.getElementById('drawerBackdrop'));
  await sleep(20);

  // Kontrola negatywna: jeśli axe przestałby widzieć cokolwiek, ten test przeszedłby
  // po cichu na zawsze. Wstrzykujemy znane naruszenie i sprawdzamy, że je łapie.
  const probe = window.document.createElement('button');
  probe.type = 'button';
  probe.id = 'axe-probe';
  probe.innerHTML = '<span aria-hidden="true">×</span>';
  // Inside a visible container: axe skips anything in a [hidden] subtree, which would make
  // the control pass for the wrong reason.
  window.document.getElementById('storyScreen')?.append(probe);
  const probeOutcome = await window.axe.run(probe, {
    runOnly: { type: 'rule', values: ['button-name'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  check('axe łapie znane naruszenie (kontrola negatywna)', probeOutcome.violations.some(v => v.id === 'button-name'), probeOutcome.violations.map(v => v.id).join(', ') || 'brak naruszeń');
  probe.remove();

  click(window.document.getElementById('openEndings'));
  await sleep(40);
  const endings = await scan('zakończenia');
  check('szuflada zakończeń nie ma naruszeń WCAG', endings.length === 0, describe(endings));
  click(window.document.getElementById('endingsBackdrop'));
  await sleep(20);

  click(window.document.getElementById('openCodex'));
  await sleep(60);
  const codex = await scan('kodeks');
  check('kodeks nie ma naruszeń WCAG', codex.length === 0, describe(codex));
  click(window.document.getElementById('drawerBackdrop'));
  await sleep(20);

  // The scan must actually exercise the page, not an empty document.
  const scanned = results.reduce((sum, item) => sum + item.passes, 0);
  check('skan objął realną liczbę reguł', scanned > 60, String(scanned));
  check('każdy stan został przeskanowany', results.length === 6, String(results.length));

  const worst = results.flatMap(item => item.violations).filter(violation => SEVERITY[violation.impact] >= 2);
  check('brak naruszeń serious i critical', worst.length === 0, describe(worst));
} catch (error) {
  failures.push(`the app threw: ${error?.stack || error}`);
  console.log(`FAIL the app threw: ${error?.stack || error}`);
}

// ── strony obsady ──────────────────────────────────────────────────────────
// They ship to Pages too, and they are plain documents: no app boot needed.
for (const [label, file] of [
  ['strona obsady', 'cinematic/voice/casting.html'],
  ['przesłuchania', 'cinematic/voice/auditions/index.html'],
]) {
  const page = new JSDOM(fs.readFileSync(file, 'utf8'), { url: `http://localhost/${file}`, pretendToBeVisual: true, runScripts: 'outside-only' });
  page.window.eval(axeSource);
  try {
    const outcome = await page.window.axe.run(page.window.document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      rules: { 'color-contrast': { enabled: false } },
    });
    const violations = outcome.violations.filter(violation => SEVERITY[violation.impact] >= 1);
    for (const violation of violations) {
      const targets = violation.nodes.slice(0, 3).map(node => node.target.join(' ')).join(' | ');
      console.log(`  ${violation.impact.padEnd(8)} ${violation.id} (${violation.nodes.length}) — ${targets}`);
    }
    check(`${label} bez naruszeń WCAG`, violations.length === 0, violations.map(v => v.id).join(', '));
  } catch (error) {
    failures.push(`${label}: ${error.message}`);
    console.log(`FAIL ${label}: ${error.message}`);
  }
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log(`all accessibility checks passed (axe-core ${axeVersion})`);
process.exit(0);
