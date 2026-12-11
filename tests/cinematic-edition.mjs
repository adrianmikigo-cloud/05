// Edytor scen: tekst narracji + key frame w tle (edition-engine).
// Uruchomienie: node --test tests/cinematic-edition.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { world, validateWorld } from '../cinematic/js/data.js';
import { resolveConditionalText } from '../cinematic/js/engines/scene-engine.js';
import { resolveDialogue } from '../cinematic/js/engines/dialogue-engine.js';
import {
  EDITION_KEY, normalizeEdition, getOverride, setSceneText, setSceneImage,
  setSceneDialogue, clearSceneOverride, clearAllOverrides, mergeEditions, countOverrides,
  applyEdition, originalOf, loadEdition, saveEdition, editionSnippet, buildDataJs,
} from '../cinematic/js/engines/edition-engine.js';

// Node nie ma localStorage — podmieniamy je tak jak w latach testów zapisu.
const store = new Map();
globalThis.localStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => { store.set(key, String(value)); },
  removeItem: key => { store.delete(key); },
};

const findScene = id => {
  for (const mission of Object.values(world.missions)) {
    const scene = mission.scenes.find(item => item.id === id);
    if (scene) return scene;
  }
  return null;
};
// Testy nie mogą zakładać konkretnej treści data.js (plik bywa wersją gracza
// z wbitymi edycjami) — szukamy scen o właściwościach, których potrzebujemy.
const findSceneWhere = predicate => {
  for (const mission of Object.values(world.missions)) {
    for (const scene of mission.scenes) if (predicate(scene)) return scene;
  }
  return null;
};
const EMPTY = normalizeEdition(null);
// Pierwsze wywołanie robi kopię oryginałów świata (pristine snapshot).
applyEdition(world, EMPTY);

test('normalizeEdition hardens every unknown shape', () => {
  assert.deepEqual(normalizeEdition(null), { version: 1, scenes: {} });
  assert.deepEqual(normalizeEdition('boom'), { version: 1, scenes: {} });
  assert.deepEqual(normalizeEdition({ scenes: [] }), { version: 1, scenes: {} });
  const dirty = normalizeEdition({
    scenes: {
      'intro-1': { text: '  Hej\r\nświat  ', image: 'keyframes/keyframe-01-x.webp' },
      'intro-2': { text: '   ', image: '../../etc/passwd' }, // wszystko odrzucone → scena znika
      'intro-3': { text: 'x'.repeat(2000) }, // powyżej limitu → ucięte do 800
      '': { text: 'bez id' },
      42: { text: 'cyfra' },
    },
  });
  assert.deepEqual(Object.keys(dirty.scenes).sort(), ['intro-1', 'intro-3']);
  assert.equal(dirty.scenes['intro-1'].text, 'Hej\nświat');
  assert.equal(dirty.scenes['intro-1'].image, 'keyframes/keyframe-01-x.webp');
  assert.equal(dirty.scenes['intro-3'].text.length, 800);
});

test('set/clear overrides are pure and drop empty fields', () => {
  const base = normalizeEdition(null);
  const withText = setSceneText(base, 'intro-1', 'Nowy tekst');
  assert.equal(countOverrides(base), 0, 'wejście nietknięte');
  assert.equal(countOverrides(withText), 1);
  const withBoth = setSceneImage(withText, 'intro-1', 'keyframes/keyframe-02-y.webp');
  assert.deepEqual(withBoth.scenes['intro-1'], { text: 'Nowy tekst', image: 'keyframes/keyframe-02-y.webp' });
  const textless = setSceneText(withBoth, 'intro-1', '   ');
  assert.deepEqual(textless.scenes['intro-1'], { image: 'keyframes/keyframe-02-y.webp' }, 'pusty tekst kasuje tylko pole tekstowe');
  const imageless = setSceneImage(textless, 'intro-1', '');
  assert.deepEqual(imageless.scenes, {}, 'pusty kadr kasuje pole, a pusta scena znika');
  const cleared = clearSceneOverride(withBoth, 'intro-1');
  assert.deepEqual(cleared.scenes, {});
  assert.deepEqual(clearAllOverrides().scenes, {});
});

test('mergeEditions lets the local layer win field by field', () => {
  const baked = normalizeEdition({ scenes: { 'intro-1': { text: 'Opublikowany', image: 'a.webp' }, 'intro-2': { text: 'Tylko data.js' } } });
  const local = normalizeEdition({ scenes: { 'intro-1': { text: 'Twoja wersja' } } });
  const merged = mergeEditions(baked, local);
  assert.equal(merged.scenes['intro-1'].text, 'Twoja wersja', 'lokalna warstwa wygrywa');
  assert.equal(merged.scenes['intro-1'].image, 'a.webp', 'pole bez zmian z data.js zostaje');
  assert.equal(merged.scenes['intro-2'].text, 'Tylko data.js', 'edycja opublikowana przeżywa bez lokalnej');
  assert.equal(countOverrides(merged), 2);
});

test('applyEdition replaces text and keyframe everywhere and restores originals', () => {
  const scene = findSceneWhere(item => Boolean(item.video && item.image));
  assert.ok(scene, 'graf ma scenę z klipem');
  const original = { ...originalOf(scene.id) };
  assert.ok(original.image && original.video, `${scene.id} ma oryginalny kadr i klip`);
  const otherImage = original.image === 'keyframes/keyframe-31-city-grid-at-night.webp'
    ? 'keyframes/keyframe-14-the-ghost-stop.webp'
    : 'keyframes/keyframe-31-city-grid-at-night.webp';
  const edited = normalizeEdition({ scenes: { [scene.id]: { text: 'Moja nocna linia.', image: otherImage } } });
  applyEdition(world, edited);
  applyEdition(world, edited); // idempotentne
  assert.equal(scene.text, 'Moja nocna linia.');
  assert.equal(scene.image, otherImage);
  assert.equal(scene.video, undefined, 'wybrany kadr zastępuje klip w tej scenie');
  assert.equal(resolveConditionalText(scene.conditionText, { flags: {}, inventory: [] }), '', 'edycja tekstu wygrywa z wariantem warunkowym');
  assert.deepEqual(validateWorld(), [], 'warstwa edycji nie psuje walidacji świata');
  applyEdition(world, EMPTY);
  assert.equal(scene.text, original.text, 'tekst wraca do oryginału');
  assert.equal(scene.image, original.image, 'kadr wraca do oryginału');
  assert.equal(scene.video, original.video, 'klip wraca po zdjęciu edycji');
});

test('applyEdition keeps the authored conditionText when only the keyframe changes', () => {
  const scene = findScene('cipher-choice');
  const originalCondition = originalOf('cipher-choice').conditionText;
  assert.ok(originalCondition && originalCondition.flag, 'cipher-choice ma wariant warunkowy');
  applyEdition(world, normalizeEdition({ scenes: { 'cipher-choice': { image: 'keyframes/keyframe-04-the-clock-face.webp' } } }));
  assert.deepEqual(scene.conditionText, originalCondition, 'sam kadr nie kasuje wariantów tekstu');
  const resolved = resolveConditionalText(scene.conditionText, { flags: { deduction_timing: true }, inventory: [] });
  assert.equal(resolved, originalCondition.true, 'warunek dalej rozwiązuje się po stronie danych');
  applyEdition(world, EMPTY);
  assert.deepEqual(scene.conditionText, originalCondition);
});

test('localStorage round-trips the local layer and survives corruption', () => {
  store.clear();
  const edition = normalizeEdition({ scenes: { 'intro-1': { text: 'Zapisane lokalnie' } } });
  assert.equal(saveEdition(edition), true);
  assert.ok(store.has(EDITION_KEY));
  assert.deepEqual(loadEdition(), edition);
  store.set(EDITION_KEY, '{nie-json');
  assert.deepEqual(loadEdition(), normalizeEdition(null), 'zepsuty zapis = pusta warstwa');
  store.set(EDITION_KEY, JSON.stringify({ scenes: { 'intro-1': { text: 12345 } } }));
  assert.deepEqual(loadEdition(), normalizeEdition(null), 'błędne typy wyrzuca');
  const originalSet = globalThis.localStorage.setItem;
  globalThis.localStorage.setItem = () => { throw new Error('quota'); };
  assert.equal(saveEdition(edition), false, 'brak pamięci nie rzuca wyjątku');
  globalThis.localStorage.setItem = originalSet;
  store.clear();
});

test('editionSnippet produces a paste-ready sceneEditions fragment', () => {
  const edition = normalizeEdition({ scenes: { 'intro-1': { text: 'Do data.js', image: 'keyframes/keyframe-14-the-ghost-stop.webp' } } });
  const snippet = editionSnippet(edition);
  assert.match(snippet, /^\/\/ FIVE VOICES/);
  assert.match(snippet, /sceneEditions: \{/);
  assert.match(snippet, /"intro-1"/);
  assert.match(snippet, /Do data.js/);
  assert.match(snippet, /keyframes\/keyframe-14-the-ghost-stop\.webp/);
  // Fragment musi dać się wkleić obok missionOrder w data.js.
  const json = snippet.slice(snippet.indexOf('{'), snippet.lastIndexOf(','));
  assert.deepEqual(JSON.parse(json), edition.scenes);
});

test('dialogue overrides are normalised, pure, and merge field by field', () => {
  const dirty = normalizeEdition({ scenes: { 'intro-2': { dialogue: { speaker: '  ZOSIA  ', text: '  Moja kwestia.  ' } } } });
  assert.deepEqual(dirty.scenes['intro-2'].dialogue, { speaker: 'ZOSIA', text: 'Moja kwestia.' });
  assert.deepEqual(normalizeEdition({ scenes: { 'intro-2': { dialogue: { speaker: 'X', text: '   ' } } } }).scenes, {}, 'pusta kwestia wyrzucana');
  const base = normalizeEdition(null);
  const withLine = setSceneDialogue(base, 'intro-2', { speaker: 'KUBA', text: 'Słowa.' });
  assert.equal(countOverrides(base), 0, 'wejście nietknięte');
  assert.deepEqual(withLine.scenes['intro-2'].dialogue, { speaker: 'KUBA', text: 'Słowa.' });
  const withBoth = setSceneText(withLine, 'intro-2', 'Tekst obok');
  assert.deepEqual(Object.keys(withBoth.scenes['intro-2']).sort(), ['dialogue', 'text']);
  const lineless = setSceneDialogue(withBoth, 'intro-2', null);
  assert.deepEqual(lineless.scenes['intro-2'], { text: 'Tekst obok' }, 'pusta kwestia kasuje tylko dialog');
  const merged = mergeEditions(normalizeEdition({ scenes: { 'intro-2': { dialogue: { text: 'Z data.js' }, image: 'a.webp' } } }), normalizeEdition({ scenes: { 'intro-2': { dialogue: { speaker: 'NINA', text: 'Lokalna' } } } }));
  assert.equal(merged.scenes['intro-2'].dialogue.text, 'Lokalna', 'lokalna kwestia wygrywa');
  assert.equal(merged.scenes['intro-2'].image, 'a.webp', 'kadr z data.js zostaje');
});

test('applyEdition replaces the whole dialogue line and restores the variants', () => {
  const scene = findSceneWhere(item => (item.dialogue?.variants || []).some(v => v.when?.flags && !v.when?.relationships));
  assert.ok(scene, 'graf ma dialog z wariantem tylko-flagowym');
  const original = { ...originalOf(scene.id) };
  const variant = scene.dialogue.variants.find(v => v.when?.flags && !v.when?.relationships);
  const flagState = { flags: { ...variant.when.flags }, inventory: [], relationships: {} };
  assert.equal(resolveDialogue(scene, flagState).variantIndex > 0, true, 'przed edycją wariant wygrywa');
  applyEdition(world, normalizeEdition({ scenes: { [scene.id]: { dialogue: { speaker: 'HALINA', text: 'To nasza ulica.' } } } }));
  const shown = resolveDialogue(scene, flagState);
  assert.equal(shown.text, 'To nasza ulica.');
  assert.equal(shown.speaker, 'HALINA');
  assert.equal(shown.variantIndex, 0, 'edycja nie ma już wariantów — linia jest zawsze ta sama');
  assert.equal(scene.video, original.video, 'sam dialog nie kasuje klipu');
  applyEdition(world, EMPTY);
  assert.equal(scene.dialogue.text, original.dialogue.text, 'oryginalna kwestia wraca');
  assert.equal(scene.dialogue.variants.length, original.dialogue.variants.length, 'warianty wracają');
  assert.equal(resolveDialogue(scene, flagState).variantIndex > 0, true, 'znów wygrywa wariant');
});

test('buildDataJs emits the whole data.js with the edits baked into scenes', async () => {
  const template = fs.readFileSync(path.join('cinematic', 'js', 'data.js'), 'utf8');
  assert.equal(buildDataJs('', world), '', 'bez szablonu nie ma pliku');
  assert.equal(buildDataJs('const x = 1;', world), '', 'bez znaczników nie ma pliku');
  applyEdition(world, normalizeEdition({ scenes: {
    'intro-1': { text: 'Wygenerowany tekst.', image: 'keyframes/keyframe-31-city-grid-at-night.webp' },
    'dawn-1': { dialogue: { speaker: 'ZOSIA', text: 'Wygenerowana kwestia.' } },
  } }));
  try {
    const file = buildDataJs(template, world);
    assert.match(file, /^\/\/ FIVE VOICES — data\.js z edytora scen/);
    assert.match(file, /const MEDIA_ROOT/);
    assert.match(file, /export const layouts/);
    assert.match(file, /export function validateWorld/);
    assert.ok(file.indexOf('export const world') < file.indexOf('export function validateWorld'), 'kolejność części zachowana');
    assert.match(file, /Wygenerowany tekst\./);
    assert.match(file, /Wygenerowana kwestia\./);
    assert.match(file, /"sceneEditions": \{\}/, 'edycje są w polach scen, nie w warstwie');
    assert.ok(!file.includes('Latarnie mrugają raz'), 'oryginał nadpisany tekstem');
    assert.ok(!file.includes('act1-anim06-keyframe-cinema.mp4'), 'klip zniknął razem z kafelkiem');
    const tmp = path.join(os.tmpdir(), `fv-data-${Date.now()}.mjs`);
    fs.writeFileSync(tmp, file, 'utf8');
    try {
      const generated = await import(pathToFileURL(tmp).href);
      assert.deepEqual(generated.validateWorld(), [], 'wygenerowany plik przechodzi walidację');
      assert.equal(generated.world.missions.prologue.scenes[0].text, 'Wygenerowany tekst.');
      assert.equal(generated.world.missions.dawn.scenes[0].dialogue.text, 'Wygenerowana kwestia.');
      assert.equal(generated.world.missions.prologue.scenes[0].conditionText, undefined, 'brak skasowanych pól w JSON');
      assert.deepEqual(generated.world.sceneEditions, {});
      assert.equal(generated.media.image('x.webp'), generated.media.image('x.webp'));
    } finally { fs.rmSync(tmp, { force: true }); }
  } finally {
    applyEdition(world, EMPTY);
    assert.deepEqual(validateWorld(), []);
  }
});

test('validateWorld rejects baked editions that point at unknown scenes', () => {
  const backup = world.sceneEditions;
  try {
    world.sceneEditions = { 'no-such-scene': { text: 'Obcy id' } };
    assert.ok(validateWorld().some(error => /sceneEditions: unknown scene no-such-scene/.test(error)));
    world.sceneEditions = { 'intro-1': { text: '' } };
    assert.ok(validateWorld().some(error => /sceneEditions intro-1/.test(error)), 'pusty tekst jest odrzucany');
    world.sceneEditions = { 'intro-1': { image: '../secret.webp' } };
    assert.ok(validateWorld().some(error => /clean relative path/.test(error)), 'ścieżka z .. jest odrzucana');
    world.sceneEditions = { 'intro-2': { dialogue: { text: '   ' } } };
    assert.ok(validateWorld().some(error => /dialogue needs a non-empty text/.test(error)), 'pusta kwestia jest odrzucana');
    world.sceneEditions = { 'intro-2': { dialogue: { text: 'OK', speaker: 'x'.repeat(41) } } };
    assert.ok(validateWorld().some(error => /dialogue speaker/.test(error)), 'zbyt długi mówca jest odrzucany');
    world.sceneEditions = { 'intro-1': { text: 'W porządku', image: 'keyframes/keyframe-14-the-ghost-stop.webp' } };
    assert.deepEqual(validateWorld(), [], 'poprawna edycja przechodzi');
  } finally {
    world.sceneEditions = backup;
    applyEdition(world, EMPTY);
    assert.deepEqual(validateWorld(), []);
  }
});
