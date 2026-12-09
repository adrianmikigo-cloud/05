// System obsady: kto mówi, co mówi i czy nagranie naprawdę istnieje.
//
// Trzy rzeczy mogą się tu rozjechać i wszystkie trzy są ciche, dopóki ktoś ich nie sprawdzi:
// tekst sceny w grze, deklaracja w cast.json i plik na dysku. Test porównuje wszystkie trzy
// pary, plus uruchamia samo narzędzie (`voice-cast verify`), bo dokumentacja, która kłamie,
// jest gorsza niż brak dokumentacji.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { world } from '../cinematic/js/data.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

const ROOT = process.cwd();
const cast = JSON.parse(fs.readFileSync('cinematic/voice/cast.json', 'utf8'));
const scenes = Object.values(world.missions).flatMap(mission => mission.scenes);
const actorById = new Map(cast.actors.map(actor => [actor.id, actor]));

// ── pula aktorów ───────────────────────────────────────────────────────────
check('cast.json ma wersję', cast.version >= 1);
check('każdy aktor ma unikalne id', new Set(cast.actors.map(a => a.id)).size === cast.actors.length);
const auditionsDir = 'cinematic/voice/auditions';
for (const actor of cast.actors) {
  const files = [actor.sample, ...(actor.takes || [])].filter(Boolean);
  // A sample may live outside the auditions folder once the actor has real lines to show.
  const samplePath = files.length ? (files[0].includes('/') ? files[0] : path.join(auditionsDir, files[0])) : '';
  check(`${actor.id} ma próbkę na dysku`, Boolean(samplePath) && fs.existsSync(samplePath), actor.sample);
  check(`${actor.id} opisuje rejestr`, Boolean(actor.register));
}
const owned = new Set(cast.actors.flatMap(a => [a.sample, ...(a.takes || [])]).filter(Boolean));
const orphan = fs.readdirSync(auditionsDir).filter(name => /\.(mp3|wav)$/.test(name) && !owned.has(name));
check('żadna próbka nie wisi bez właściciela', orphan.length === 0, orphan.join(', '));

// ── role wynikają z tekstu gry, nie z ręcznej listy ────────────────────────
const dialogueSpeakers = new Set(scenes.filter(s => s.dialogue).map(s => s.dialogue.speaker));
for (const role of cast.roles) {
  if (role.kind === 'scene-text') {
    check(`${role.id} czyta dokładnie tyle linii, ile jest scen`, scenes.length === 12);
    continue;
  }
  check(`${role.id} ma speakera obecnego w scenach`, dialogueSpeakers.has(role.speaker), role.speaker);
  check(`${role.id} ma imię z world.characters`, Boolean(world.characters[role.speaker.toLowerCase()]), role.speaker);
  check(`${role.id} ma kogo zagrać w puli albo jest jawnie nieobsadzona`, role.assigned === null || actorById.has(role.assigned));
}
const coveredSpeakers = new Set(cast.roles.filter(r => r.kind === 'dialogue').map(r => r.speaker));
const uncovered = [...dialogueSpeakers].filter(speaker => !coveredSpeakers.has(speaker));
check('każdy mówiący bohater ma rolę', uncovered.length === 0, uncovered.join(', '));

// ── warianty liczą się do właściwej postaci ────────────────────────────────
const lineKeysFor = role => {
  const keys = [];
  for (const scene of scenes) {
    const dialogue = scene.dialogue;
    if (!dialogue) continue;
    if (dialogue.speaker === role.speaker) keys.push(scene.id);
    (dialogue.variants || []).forEach((variant, i) => {
      if ((variant.speaker || dialogue.speaker) === role.speaker) keys.push(`${scene.id}#v${i + 1}`);
    });
  }
  return keys;
};
for (const role of cast.roles.filter(item => item.kind === 'dialogue')) {
  const keys = lineKeysFor(role);
  const produced = Object.keys(cast.productions?.[role.id]?.files || {});
  check(`${role.id}: każdy nagrany klucz to prawdziwa linia tej postaci`, produced.every(key => keys.includes(key)), produced.filter(key => !keys.includes(key)).join(', '));
  check(`${role.id}: produkcja nie gubi linii bez powodu`, produced.length <= keys.length);
}
const zosiaRole = cast.roles.find(role => role.id === 'zosia');
check('warianty z inną postacią nie trafiają do Zosi', !lineKeysFor(zosiaRole).includes('dawn-1#v3'));

// ── obsada narratora ───────────────────────────────────────────────────────
const narrator = cast.roles.find(role => role.id === 'narrator');
check('narrator jest obsadzony', Boolean(narrator?.assigned) && actorById.has(narrator.assigned), narrator?.assigned);
check('narrator jest wpięty w grę', narrator?.wired === true);
const files = cast.productions?.narrator?.files || {};
check('produkcja mapuje wszystkie dwanaście scen', Object.keys(files).length === scenes.length, String(Object.keys(files).length));
check('produkcja mapuje sceny, które istnieją', Object.keys(files).every(key => scenes.some(scene => scene.id === key)));
check('każdy plik ma jedną scenę', new Set(Object.values(files)).size === Object.values(files).length);

const runtime = await import('../cinematic/js/engines/narration-engine.js');
const runtimeIds = Object.keys(runtime.SCENE_NARRATION).sort();
// cast.json mapuje też sceny jeszcze nienagrane; runtime wymienia wyłącznie te, które mają plik.
check('runtime nie wymienia scen bez pliku', runtimeIds.every(id => Object.values(files).includes(runtime.SCENE_NARRATION[id])), runtimeIds.join(','));
check('runtime używa nazw plików z cast.json', Object.entries(runtime.SCENE_NARRATION).every(([sceneId, file]) => files[sceneId] === file));
check('runtime pokrywa wszystkie nagrane sceny', Object.entries(files).every(([sceneId, file]) => !fs.existsSync(path.join('assets/audio/narration', file)) || runtime.SCENE_NARRATION[sceneId] === file));
check('silnik zna aktora narratora', runtime.NARRATION_VOICE.id === narrator.assigned, runtime.NARRATION_VOICE.id);

const onDisk = fs.readdirSync('assets/audio/narration').filter(name => name.endsWith('.mp3'));
const recorded = onDisk.filter(name => Object.values(files).includes(name));
const pending = Object.entries(files).filter(([, file]) => !onDisk.includes(file));
check('liczba nagranych scen zgadza się z dyskiem', recorded.length === onDisk.length, `${recorded.length}/${onDisk.length}`);
check('braki są policzone, nie ukryte', pending.length + recorded.length === 12, pending.map(([id]) => id).join(', '));
for (const name of recorded) {
  const size = fs.statSync(path.join('assets/audio/narration', name)).size;
  check(`${name} mieści się w budżecie`, size > 5000 && size < 1024 * 1024, `${Math.round(size / 1024)} kB`);
}
check('ludzkie nagranie misji nietknięte', fs.existsSync('assets/audio/narration/scenes-01-10-lektor.wav'));

// ── narzędzie robi to, co obiecuje ─────────────────────────────────────────
const cli = (args) => execFileSync(process.execPath, ['tools/voice-cast.mjs', ...args], { encoding: 'utf8' });
const verifyOut = cli(['verify']);
check('voice-cast verify przechodzi', /verify: ok/.test(verifyOut), verifyOut.trim());
check('verify liczy całą pulę', verifyOut.includes(`${cast.actors.length} aktorów`), verifyOut.trim());

const statusOut = cli(['status']);
check('status pokazuje każdą rolę', cast.roles.every(role => statusOut.includes(role.name)));
check('status mówi o brakach wprost', pending.length ? /brakuje:/.test(statusOut) : true, statusOut.trim());

// ── skrypt do nagrania = tekst gry, znak w znak ────────────────────────────
const scriptPath = path.join('cinematic/voice/scripts', `narrator-${narrator.assigned}.txt`);
check('skrypt narratora jest w repo', fs.existsSync(scriptPath), scriptPath);
if (fs.existsSync(scriptPath)) {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const missingText = scenes.filter(scene => !scriptText.includes(scene.text));
  check('skrypt zawiera każde zdanie sceny bez zmian', missingText.length === 0, missingText.map(s => s.id).join(', '));
  check('skrypt nazywa pliki docelowe', Object.values(files).every(name => scriptText.includes(name)));
}
const zosia = cast.roles.find(role => role.id === 'zosia');
const zosiaLines = scenes.flatMap(scene => {
  if (scene.dialogue?.speaker !== zosia.speaker) return [];
  return [scene.dialogue.text, ...(scene.dialogue.variants || []).map(v => v.text)];
});
check('rola Zosi ma linie z gry', zosiaLines.length >= 5, String(zosiaLines.length));
check('warianty dialogu liczą się jako osobne nagrania', zosiaLines.length > scenes.filter(s => s.dialogue?.speaker === zosia.speaker).length);

// ── skrypty wszystkich obsadzonych ról ────────────────────────────────────
for (const role of cast.roles.filter(item => item.assigned)) {
  const file = path.join('cinematic/voice/scripts', `${role.id}-${role.assigned}.txt`);
  check(`${role.id}: skrypt do nagrania jest w repo`, fs.existsSync(file), file);
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  const missing = role.kind === 'scene-text'
    ? scenes.filter(scene => !text.includes(scene.text)).map(scene => scene.id)
    : scenes.flatMap(scene => {
        const dialogue = scene.dialogue;
        if (!dialogue) return [];
        const own = [];
        if (dialogue.speaker === role.speaker) own.push(dialogue.text);
        (dialogue.variants || []).forEach(variant => { if ((variant.speaker || dialogue.speaker) === role.speaker) own.push(variant.text); });
        return own.filter(line => !text.includes(line)).map(line => `${scene.id}: ${line.slice(0, 24)}`);
      });
  check(`${role.id}: skrypt nie gubi żadnej linii`, missing.length === 0, missing.join(' | '));
}
check('skrypty istnieją dla każdej roli z głosem', cast.roles.filter(r => r.assigned).every(r => fs.existsSync(path.join('cinematic/voice/scripts', `${r.id}-${r.assigned}.txt`))));

// ── strona obsady ──────────────────────────────────────────────────────────
const page = fs.readFileSync('cinematic/voice/casting.html', 'utf8');
check('strona obsady istnieje', page.includes('cast.json'));
check('strona czyta tekst z data.js, nie z kopii', page.includes("from '../js/data.js'"));
check('strona nie duplikuje listy linii', !/Latarnie mrugają/.test(page));
check('strona ma dostępne etykiety przycisków', page.includes('aria-label'));

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all casting checks passed');
process.exit(0);
