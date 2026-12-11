// Edytor scen: tekst narracji + key frame w tle (edition-engine).
// Uruchomienie: node --test tests/cinematic-edition.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, validateWorld } from '../cinematic/js/data.js';
import { resolveConditionalText } from '../cinematic/js/engines/scene-engine.js';
import {
  EDITION_KEY, normalizeEdition, getOverride, setSceneText, setSceneImage,
  clearSceneOverride, clearAllOverrides, mergeEditions, countOverrides,
  applyEdition, originalOf, loadEdition, saveEdition, editionSnippet,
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
  const scene = findScene('intro-1');
  const original = { ...originalOf('intro-1') };
  assert.ok(original.image && original.video, 'intro-1 ma oryginalny kadr i klip');
  const edited = normalizeEdition({ scenes: { 'intro-1': { text: 'Moja nocna linia.', image: 'keyframes/keyframe-31-city-grid-at-night.webp' } } });
  applyEdition(world, edited);
  applyEdition(world, edited); // idempotentne
  assert.equal(scene.text, 'Moja nocna linia.');
  assert.equal(scene.image, 'keyframes/keyframe-31-city-grid-at-night.webp');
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

test('validateWorld rejects baked editions that point at unknown scenes', () => {
  const backup = world.sceneEditions;
  try {
    world.sceneEditions = { 'no-such-scene': { text: 'Obcy id' } };
    assert.ok(validateWorld().some(error => /sceneEditions: unknown scene no-such-scene/.test(error)));
    world.sceneEditions = { 'intro-1': { text: '' } };
    assert.ok(validateWorld().some(error => /sceneEditions intro-1/.test(error)), 'pusty tekst jest odrzucany');
    world.sceneEditions = { 'intro-1': { image: '../secret.webp' } };
    assert.ok(validateWorld().some(error => /clean relative path/.test(error)), 'ścieżka z .. jest odrzucana');
    world.sceneEditions = { 'intro-1': { text: 'W porządku', image: 'keyframes/keyframe-14-the-ghost-stop.webp' } };
    assert.deepEqual(validateWorld(), [], 'poprawna edycja przechodzi');
  } finally {
    world.sceneEditions = backup;
    applyEdition(world, EMPTY);
    assert.deepEqual(validateWorld(), []);
  }
});
