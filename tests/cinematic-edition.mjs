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
  setSceneHeader, setChoiceLabel, setDialogueVariant, setSceneInspect,
  setMissionHeader, originalMission, parseEdition, setMissionObjective,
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

// --- nagłówek sceny, etykiety wyborów, własny kadr z URL (rozwój edytora) ---

test('scene header fields normalise, apply, and restore the original', () => {
  const scene = findScene('intro-1');
  const before = { title: scene.title, kicker: scene.kicker, location: scene.location, caption: scene.caption };
  try {
    let next = setSceneHeader({}, 'intro-1', { title: '  Mój   tytuł ', kicker: ' NOWC ', location: 'ŚRÓDMIEŚCIE · 02:00', caption: 'Podpis  kadru' });
    assert.equal(countOverrides(next), 1);
    assert.deepEqual(normalizeEdition(next).scenes['intro-1'],
      { title: 'Mój tytuł', kicker: 'NOWC', location: 'ŚRÓDMIEŚCIE · 02:00', caption: 'Podpis kadru' });

    applyEdition(world, next);
    assert.equal(scene.title, 'Mój tytuł');
    assert.equal(scene.kicker, 'NOWC');
    assert.equal(scene.location, 'ŚRÓDMIEŚCIE · 02:00');
    assert.equal(scene.caption, 'Podpis kadru');

    // Puste pole kasuje nadpis (app.js porównuje z oryginałem i wysyła '');
    // puste wszystkie pola = scena wraca do wersji z data.js.
    next = setSceneHeader(next, 'intro-1', { title: '', kicker: '', location: '', caption: '' });
    assert.equal(countOverrides(next), 0, 'sam nagłówek równy oryginałowi nie zostawia edycji');
    applyEdition(world, next);
    assert.equal(scene.title, before.title);
    assert.equal(scene.kicker, before.kicker);
    assert.equal(scene.location, before.location);
    assert.equal(scene.caption, before.caption);
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.equal(scene.title, before.title);
    assert.deepEqual(validateWorld(), []);
  }
});

test('choice labels override one button and restore the authored text', () => {
  const scene = findScene('intro-choice');
  assert.ok(scene.choices?.length >= 2, 'scena intro-choice ma wybory');
  const [first, second] = scene.choices;
  const before = first.label;
  try {
    let next = setChoiceLabel({}, 'intro-choice', first.id, '  Zaufajmy Halinie — inaczej!  ');
    assert.equal(countOverrides(next), 1);
    assert.equal(normalizeEdition(next).scenes['intro-choice'].choiceLabels[first.id], 'Zaufajmy Halinie — inaczej!');

    applyEdition(world, next);
    assert.equal(scene.choices[0].label, 'Zaufajmy Halinie — inaczej!');
    assert.equal(scene.choices[1].label, second.label, 'drugi wybór nietknięty');

    next = setChoiceLabel(next, 'intro-choice', first.id, '');
    assert.equal(countOverrides(next), 0, 'pusta etykieta kasuje nadpis');
    applyEdition(world, next);
    assert.equal(scene.choices[0].label, before);
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.equal(scene.choices[0].label, before);
    assert.deepEqual(validateWorld(), []);
  }
});

test('a custom frame URL passes through while hostile strings are rejected', () => {
  const url = 'https://cdn.example.com/frames/kadr-01.webp';
  const ok = setSceneImage({}, 'intro-1', url);
  assert.equal(ok.scenes['intro-1'].image, url);
  assert.equal(normalizeEdition(ok).scenes['intro-1'].image, url, 'URL przeżywa normalizację');

  const spaced = setSceneImage({}, 'intro-1', 'https://cdn.example.com/a b.webp');
  assert.equal(countOverrides(spaced), 0, 'spacja w adresie = odrzucone');
  const quoted = setSceneImage({}, 'intro-1', 'https://cdn.example.com/x"onerror="alert(1)');
  assert.equal(countOverrides(quoted), 0, 'cudzysłowy = odrzucone');
  const dotted = setSceneImage({}, 'intro-1', '../../etc/passwd');
  assert.equal(countOverrides(dotted), 0, 'ścieżka z .. = odrzucone');

  try {
    world.sceneEditions = { 'intro-1': { image: url } };
    applyEdition(world, mergeEditions(world.sceneEditions, null));
    assert.equal(findScene('intro-1').image, url, 'kadr z URL działa po nałożeniu');
    assert.deepEqual(validateWorld(), []);
  } finally {
    world.sceneEditions = {};
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual(validateWorld(), []);
  }
});

// --- warianty warunkowe dialogu i ślad do zbadania (rozwój edytora) ---

test('dialogue variant overrides patch one line and keep the conditions', () => {
  const scene = findScene('archive-1');
  assert.ok(scene.dialogue?.variants?.length >= 2, 'archive-1 ma warianty');
  const before = JSON.parse(JSON.stringify(scene.dialogue.variants));
  const baseBefore = { text: scene.dialogue.text, speaker: scene.dialogue.speaker };
  try {
    let next = setDialogueVariant({}, 'archive-1', 0, { text: '  Inaczej, niż brzmiało.  ' });
    assert.equal(countOverrides(next), 1);
    assert.deepEqual(next.scenes['archive-1'].dialogueVariants, [{ i: 0, text: 'Inaczej, niż brzmiało.' }]);

    applyEdition(world, next);
    assert.equal(scene.dialogue.variants[0].text, 'Inaczej, niż brzmiało.');
    assert.deepEqual(scene.dialogue.variants[0].when, before[0].when, 'warunek wariantu nietknięty');
    assert.equal(scene.dialogue.variants[1].text, before[1].text, 'drugi wariant nietknięty');
    assert.deepEqual({ text: scene.dialogue.text, speaker: scene.dialogue.speaker }, baseBefore, 'linia bazowa nietknięta');
    assert.equal(scene.dialogue.speaker, 'HALINA', 'mówca bazowy nietknięty');

    // Sam mówca wariantu (tekst pusty = zostaje oryginał).
    next = setDialogueVariant(next, 'archive-1', 1, { speaker: 'NINA' });
    applyEdition(world, next);
    assert.equal(scene.dialogue.variants[1].speaker, 'NINA');
    assert.equal(scene.dialogue.variants[1].text, before[1].text, 'tekst drugiego wariantu zostaje');

    // Pusty tekst i pusty mówca = nadpis znika, wraca oryginał.
    next = setDialogueVariant(next, 'archive-1', 0, { text: '' });
    next = setDialogueVariant(next, 'archive-1', 1, { speaker: '' });
    assert.equal(countOverrides(next), 0, 'puste warianty nie zostawiają edycji');
    applyEdition(world, next);
    assert.deepEqual(scene.dialogue.variants, before);
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual(scene.dialogue.variants, before);
    assert.deepEqual(validateWorld(), []);
  }
});

test('a base dialogue override still wins over variant patches', () => {
  const scene = findScene('archive-1');
  try {
    let next = setDialogueVariant({}, 'archive-1', 0, { text: 'Wariant zostaje w tle' });
    next = setSceneDialogue(next, 'archive-1', { speaker: 'ZOSIA', text: 'Zawsze ta linia.' });
    applyEdition(world, next);
    assert.equal(scene.dialogue.text, 'Zawsze ta linia.', 'baza zastępuje warianty');
    assert.equal(scene.dialogue.variants, undefined, 'warianty znikają za bazą');
    next = clearSceneOverride(next, 'archive-1');
    applyEdition(world, next);
    assert.equal(scene.dialogue.variants.length, 2, 'po skasowaniu warianty wracają');
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual(validateWorld(), []);
  }
});

test('inspect clue and item override while the flag stays', () => {
  const scene = findScene('intro-1');
  const before = { ...scene.inspect };
  try {
    let next = setSceneInspect({}, 'intro-1', { clue: '  Świeży ślad na słupku.  ', item: '  Nowy przedmiot  ' });
    assert.equal(countOverrides(next), 1);
    applyEdition(world, next);
    assert.equal(scene.inspect.clue, 'Świeży ślad na słupku.');
    assert.equal(scene.inspect.item, 'Nowy przedmiot');
    assert.equal(scene.inspect.flag, before.flag, 'flaga inspekcji nietknięta');

    // Tylko clue — przedmiot wraca do oryginału.
    next = setSceneInspect({}, 'intro-1', { clue: 'Tylko clue' });
    assert.equal(next.scenes['intro-1'].inspect.item, undefined);
    applyEdition(world, next);
    assert.equal(scene.inspect.clue, 'Tylko clue');
    assert.equal(scene.inspect.item, before.item);

    // Puste oba pola = brak edycji.
    next = setSceneInspect(next, 'intro-1', { clue: '', item: '' });
    assert.equal(countOverrides(next), 0);
    applyEdition(world, next);
    assert.deepEqual(scene.inspect, before);
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual(scene.inspect, before);
    assert.deepEqual(validateWorld(), []);
  }
});

test('an edition carrying only variants or only inspect survives normalisation', () => {
  const variants = normalizeEdition({ scenes: { 'archive-1': { dialogueVariants: [{ i: 1, text: 'Hej' }] } } });
  assert.equal(countOverrides(variants), 1);
  assert.equal(variants.scenes['archive-1'].dialogueVariants[0].i, 1);
  const inspect = normalizeEdition({ scenes: { 'intro-1': { inspect: { clue: 'C' } } } });
  assert.equal(countOverrides(inspect), 1);
  assert.deepEqual(inspect.scenes['intro-1'].inspect, { clue: 'C' });
  // Bzdurne kształty odrzucone.
  assert.equal(normalizeEdition({ scenes: { 'intro-1': { dialogueVariants: 'x' } } }).scenes['intro-1'], undefined);
  assert.equal(normalizeEdition({ scenes: { 'intro-1': { inspect: [] } } }).scenes['intro-1'], undefined);
  assert.deepEqual(validateWorld(), []);
});

// --- import edycji i edycja kart misji (rozwój edytora) ---

test('parseEdition reads the editor snippet, JSON and the raw scene map', () => {
  const edition = normalizeEdition({
    scenes: { 'intro-1': { text: 'Hej' } },
    missions: { prologue: { title: 'Nowy tytuł' } },
  });
  // Fragment z editionSnippet (scena + misja).
  const snippet = editionSnippet(edition);
  assert.ok(snippet.includes('sceneEditions:'), 'fragment ma sceneEditions');
  assert.ok(snippet.includes('missionEditions:'), 'fragment ma missionEditions przy misjach');
  const fromSnippet = parseEdition(snippet);
  assert.equal(fromSnippet.scenes['intro-1'].text, 'Hej');
  assert.deepEqual(fromSnippet.missions.prologue, { title: 'Nowy tytuł' });
  // Pełny JSON.
  const fromJson = parseEdition(JSON.stringify(edition));
  assert.equal(fromJson.scenes['intro-1'].text, 'Hej');
  // Sama mapa scen (bez obudowy).
  const raw = parseEdition('{"archive-1":{"text":"raw"}}');
  assert.equal(raw.scenes['archive-1'].text, 'raw');
  // Śmieci i puste — null, nie crash.
  assert.equal(parseEdition('to nie jest plik'), null);
  assert.equal(parseEdition('{}'), null);
  assert.equal(parseEdition('{"foo":1}'), null);
  assert.equal(parseEdition(''), null);
  assert.equal(parseEdition(null), null);
  assert.deepEqual(validateWorld(), []);
});

test('mission header edits apply to the chapter card and restore', () => {
  const mission = world.missions.prologue;
  const before = { title: mission.title, chapter: mission.chapter, location: mission.location, description: mission.description };
  try {
    let next = setMissionHeader({}, 'prologue', { title: '  Ulica bez nazwy  ', chapter: ' DRUGI AKT ' });
    assert.equal(countOverrides(next), 1, 'misja liczy się do edycji');
    assert.deepEqual(next.missions.prologue, { title: 'Ulica bez nazwy', chapter: 'DRUGI AKT' });
    applyEdition(world, next);
    assert.equal(mission.title, 'Ulica bez nazwy');
    assert.equal(mission.chapter, 'DRUGI AKT');
    assert.equal(mission.location, before.location, 'pozostałe pola nietknięte');
    assert.equal(mission.description, before.description);

    // Oryginał do porównania w UI (cele w pristine też są, ale tu sprawdzamy pola karty).
    const missionOriginalNow = originalMission('prologue');
    assert.deepEqual(
      { title: missionOriginalNow.title, chapter: missionOriginalNow.chapter, location: missionOriginalNow.location, description: missionOriginalNow.description },
      before,
    );

    // Puste pola = powrót do data.js.
    next = setMissionHeader(next, 'prologue', { title: '', chapter: '' });
    assert.equal(countOverrides(next), 0);
    applyEdition(world, next);
    assert.deepEqual({ title: mission.title, chapter: mission.chapter, location: mission.location, description: mission.description }, before);
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual({ title: mission.title, chapter: mission.chapter }, { title: before.title, chapter: before.chapter });
    assert.deepEqual(validateWorld(), []);
  }
});

test('published missionEditions merge under local edits', () => {
  const mission = world.missions.prologue;
  const before = { title: mission.title, chapter: mission.chapter };
  try {
    world.missionEditions = { prologue: { chapter: 'PUBLIKOWANY' } };
    const local = setMissionHeader({}, 'prologue', { title: 'Lokalny' });
    applyEdition(world, local);
    assert.equal(mission.chapter, 'PUBLIKOWANY', 'publikacja zostaje, gdy lokalnie nie zmienione');
    assert.equal(mission.title, 'Lokalny', 'lokalna wygrywa');
    // Wyłączenie publikacji wraca rozdział do oryginału.
    delete world.missionEditions;
    applyEdition(world, local);
    assert.equal(mission.chapter, before.chapter);
    assert.equal(mission.title, 'Lokalny');
    assert.deepEqual(validateWorld(), []);
  } finally {
    delete world.missionEditions;
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual({ title: mission.title, chapter: mission.chapter }, before);
  }
});

test('mergeEditions combines mission maps with the later source winning', () => {
  const merged = mergeEditions(
    { scenes: {}, missions: { prologue: { title: 'Stary', chapter: 'A' } } },
    { scenes: {}, missions: { prologue: { title: 'Nowy' }, dawn: { title: 'Finał' } } },
  );
  assert.deepEqual(merged.missions.prologue, { title: 'Nowy', chapter: 'A' }, 'pole z pierwszego źródła zostaje');
  assert.deepEqual(merged.missions.dawn, { title: 'Finał' });
  // Bzdurne kształty odrzucone przy normalizacji.
  const clean = normalizeEdition({ missions: { prologue: 'x', 'BAD ID!': { title: 'nope' } } });
  assert.equal(clean.missions, undefined);
  assert.deepEqual(validateWorld(), []);
});

// --- cele misji (rozwój edytora) ---

test('mission objective text overrides one entry and restores', () => {
  const mission = world.missions.prologue;
  const before = JSON.parse(JSON.stringify(mission.objectives));
  assert.ok(before.length >= 2, 'prologue ma cele');
  try {
    let next = setMissionObjective({}, 'prologue', 'clue-stop', '  Sprawdź przystanek dokładnie  ');
    assert.equal(countOverrides(next), 1, 'cel liczy się do edycji');
    assert.deepEqual(next.missions.prologue.objectives, { 'clue-stop': 'Sprawdź przystanek dokładnie' });

    applyEdition(world, next);
    assert.equal(mission.objectives[0].text, 'Sprawdź przystanek dokładnie');
    assert.equal(mission.objectives[0].id, before[0].id, 'id nietknięte');
    assert.equal(mission.objectives[0].type, before[0].type, 'typ nietknięty');
    assert.equal(mission.objectives[1].text, before[1].text, 'drugi cel nietknięty');

    // Puste pole = powrót do oryginału.
    next = setMissionObjective(next, 'prologue', 'clue-stop', '');
    assert.equal(countOverrides(next), 0);
    applyEdition(world, next);
    assert.deepEqual(mission.objectives, before);
    assert.deepEqual(validateWorld(), []);
  } finally {
    applyEdition(world, normalizeEdition(null));
    assert.deepEqual(mission.objectives, before);
    assert.deepEqual(validateWorld(), []);
  }
});

test('mission entries merge objectives per key with the later source winning', () => {
  const merged = mergeEditions(
    { scenes: {}, missions: { prologue: { objectives: { 'clue-stop': 'A', 'choose-route': 'B' } } } },
    { scenes: {}, missions: { prologue: { title: 'T', objectives: { 'clue-stop': 'Lokalna' } } } },
  );
  assert.equal(merged.missions.prologue.title, 'T');
  assert.deepEqual(merged.missions.prologue.objectives, { 'clue-stop': 'Lokalna', 'choose-route': 'B' },
    'cele merge po kluczu — lokalny wygrywa ten klucz, drugi zostaje');
  // Normalizacja odrzuca bzdury.
  assert.equal(normalizeEdition({ missions: { prologue: { objectives: 'x' } } }).missions, undefined);
  assert.equal(normalizeEdition({ missions: { prologue: { objectives: { 'BAD ID!': 't' } } } }).missions, undefined);
  assert.deepEqual(validateWorld(), []);
});
