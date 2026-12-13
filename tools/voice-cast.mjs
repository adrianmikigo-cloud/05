#!/usr/bin/env node
// voice-cast — casting pipeline for FIVE VOICES, outside the app.
//
//   node tools/voice-cast.mjs status        kto gra, ile linii, czego brakuje
//   node tools/voice-cast.mjs script <rola> gotowy tekst do nagrania (voice/scripts/<rola>-<aktor>.txt)
//   node tools/voice-cast.mjs verify        spójność obsady, map i skryptów (exit 1 przy dryfie)
//
// The cast lives in `cinematic/voice/cast.json`; the lines always come from
// `cinematic/js/data.js`, so a scene and its recording can never drift apart.
// This tool is cwd-independent: every path resolves against the repository root.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAST_PATH = path.join(ROOT, 'cinematic', 'voice', 'cast.json');
const DATA_PATH = path.join(ROOT, 'cinematic', 'js', 'data.js');
const SCRIPTS_DIR = path.join(ROOT, 'cinematic', 'voice', 'scripts');
const NARRATION_DIR = path.join(ROOT, 'assets', 'audio', 'narration');
const DIALOGUE_DIR = path.join(ROOT, 'assets', 'audio', 'dialogue');

const { world } = await import(path.join(ROOT, 'cinematic', 'js', 'data.js'));
const { SCENE_NARRATION, DIALOGUE_CAST } = await import(path.join(ROOT, 'cinematic', 'js', 'engines', 'narration-engine.js'));
const cast = JSON.parse(fs.readFileSync(CAST_PATH, 'utf8'));

const scenes = Object.values(world.missions).flatMap(mission => mission.scenes);
const actorsById = new Map(cast.actors.map(actor => [actor.id, actor]));

// Every line a role speaks, in story order: base line first, then variants —
// the same order the voice scripts are generated in. A line the cast has not
// produced yet still appears here, with the target file name the convention
// gives it, so `status` can say what is missing instead of hiding it.
function suggestedFile(role, key, sceneIndex) {
  if (role.kind === 'scene-text') return `scene-${String(sceneIndex + 1).padStart(2, '0')}-${key}.mp3`;
  return `${role.id}-${key.replace('#v', '-v')}.mp3`;
}
function linesFor(role) {
  const production = cast.productions?.[role.id]?.files || {};
  const lines = [];
  if (role.kind === 'scene-text') {
    scenes.forEach((scene, index) => {
      lines.push({ key: scene.id, text: scene.text, file: production[scene.id] || suggestedFile(role, scene.id, index), produced: Boolean(production[scene.id]) });
    });
    return lines;
  }
  for (const scene of scenes) {
    const dialogue = scene.dialogue;
    if (!dialogue) continue;
    const speakerOf = variant => (variant?.speaker || dialogue.speaker);
    if (dialogue.speaker === role.speaker) {
      lines.push({ key: scene.id, text: dialogue.text, file: production[scene.id] || suggestedFile(role, scene.id, 0), produced: Boolean(production[scene.id]) });
    }
    (dialogue.variants || []).forEach((variant, index) => {
      const key = `${scene.id}#v${index + 1}`;
      if (speakerOf(variant) === role.speaker) {
        lines.push({ key, text: variant.text, file: production[key] || suggestedFile(role, key, 0), produced: Boolean(production[key]) });
      }
    });
  }
  return lines;
}

const exists = file => {
  try { return fs.existsSync(file); } catch { return false; }
};
const sizeOf = file => { try { return fs.statSync(file).size; } catch { return 0; } };

function dirFor(role) {
  const declared = cast.productions?.[role.id]?.dir;
  return declared ? path.join(ROOT, declared) : (role.kind === 'scene-text' ? NARRATION_DIR : DIALOGUE_DIR);
}
function dirLabelFor(role) {
  return cast.productions?.[role.id]?.dir || path.relative(ROOT, dirFor(role)).split(path.sep).join('/');
}

function missingOnDisk(role) {
  const dir = dirFor(role);
  return linesFor(role).filter(line => !exists(path.join(dir, line.file)) || sizeOf(path.join(dir, line.file)) < 1000);
}

function scriptPathFor(role) {
  return path.join(SCRIPTS_DIR, `${role.id}-${role.assigned}.txt`);
}

function scriptBody(role) {
  const actor = actorsById.get(role.assigned);
  const lines = linesFor(role);
  const missing = missingOnDisk(role);
  const header = [
    `# ${role.name} — ${actor.label} (${actor.id})`,
    `# ${actor.register}. ${lines.length} linii, ${lines.length - missing.length} gotowych, ${missing.length} do nagrania.`,
    '# Tekst pochodzi z cinematic/js/data.js — nie edytuj tego pliku ręcznie, wygeneruj ponownie:',
    `#   node tools/voice-cast.mjs script ${role.id}`,
  ];
  const blocks = lines.map((line, index) => [
    `== ${String(index + 1).padStart(2, '0')} ${line.key} -> ${dirLabelFor(role)}/${line.file}`,
    line.text,
    '',
  ].join('\n'));
  return `${header.join('\n')}\n${blocks.join('\n')}`;
}

// ── status ─────────────────────────────────────────────────────────────────
function status() {
  const rows = cast.roles.map(role => {
    const actor = role.assigned ? actorsById.get(role.assigned) : null;
    const lines = linesFor(role);
    const missing = missingOnDisk(role);
    const who = actor ? `${actor.label} (${actor.id})` : 'bez obsady';
    const tail = missing.length
      ? ` · brakuje: ${missing.map(line => line.file).join(', ')}`
      : ' · komplet nagrań';
    return `${role.name} · ${role.id} · ${who} · ${lines.length} linii · nagrano ${lines.length - missing.length}${tail}`;
  });
  console.log(`voice-cast status — ${world.title}`);
  for (const row of rows) console.log(row);
  const total = cast.roles.reduce((sum, role) => sum + linesFor(role).length, 0);
  const missing = cast.roles.reduce((sum, role) => sum + missingOnDisk(role).length, 0);
  console.log(`razem: ${total} linii · nagrano ${total - missing} · brakuje ${missing}`);
}

// ── script <role> ──────────────────────────────────────────────────────────
function script(roleId) {
  const wanted = String(roleId || '').toLowerCase();
  const role = cast.roles.find(item => item.id === wanted || item.name.toLowerCase() === wanted);
  if (!role) { console.error(`script: nieznana rola „${roleId}” — znam: ${cast.roles.map(item => item.id).join(', ')}`); process.exit(1); }
  if (!role.assigned) { console.error(`script: rola ${role.name} nie ma obsady — najpierw przypisz aktora w cast.json`); process.exit(1); }
  const file = scriptPathFor(role);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, scriptBody(role), 'utf8');
  const lines = linesFor(role);
  console.log(`script: ${path.relative(ROOT, file)} — ${lines.length} linii dla ${role.name} (${role.assigned})`);
}

// ── verify ─────────────────────────────────────────────────────────────────
function verify() {
  const drift = [];
  if (!(cast.version >= 1)) drift.push('cast.json: brak wersji');
  if (new Set(cast.actors.map(actor => actor.id)).size !== cast.actors.length) drift.push('cast.json: powtórzone id aktora');
  for (const role of cast.roles) {
    if (role.assigned && !actorsById.has(role.assigned)) drift.push(`${role.id}: przypisany aktor ${role.assigned} nie istnieje w puli`);
    const produced = Object.keys(cast.productions?.[role.id]?.files || {});
    const real = new Set();
    for (const scene of scenes) {
      if (role.kind === 'scene-text') { real.add(scene.id); continue; }
      const dialogue = scene.dialogue;
      if (!dialogue) continue;
      if (dialogue.speaker === role.speaker) real.add(scene.id);
      (dialogue.variants || []).forEach((variant, index) => {
        if ((variant.speaker || dialogue.speaker) === role.speaker) real.add(`${scene.id}#v${index + 1}`);
      });
    }
    for (const key of produced) if (!real.has(key)) drift.push(`${role.id}: nagrany klucz ${key} nie jest linią tej postaci w data.js`);
    if (produced.length > real.size) drift.push(`${role.id}: produkcja ma więcej kluczy (${produced.length}) niż linii w grze (${real.size})`);
    if (role.assigned) {
      const file = scriptPathFor(role);
      if (!exists(file)) drift.push(`${role.id}: brak skryptu ${path.relative(ROOT, file)}`);
      else {
        const text = fs.readFileSync(file, 'utf8');
        for (const line of linesFor(role)) {
          if (!text.includes(line.text)) drift.push(`${role.id}: skrypt gubi linię ${line.key}`);
          if (!text.includes(line.file)) drift.push(`${role.id}: skrypt nie nazywa pliku ${line.file}`);
        }
      }
    }
  }
  // Runtime maps ↔ cast.json productions (both directions).
  const narratorFiles = cast.productions?.narrator?.files || {};
  for (const [sceneId, file] of Object.entries(SCENE_NARRATION)) {
    if (narratorFiles[sceneId] !== file) drift.push(`runtime SCENE_NARRATION[${sceneId}] = ${file}, cast.json = ${narratorFiles[sceneId]}`);
  }
  for (const [sceneId, file] of Object.entries(narratorFiles)) {
    if (SCENE_NARRATION[sceneId] !== file) drift.push(`cast.json narrator[${sceneId}] = ${file}, runtime = ${SCENE_NARRATION[sceneId]}`);
  }
  for (const [speaker, entry] of Object.entries(DIALOGUE_CAST)) {
    const role = cast.roles.find(item => item.speaker === speaker && item.kind === 'dialogue');
    if (!role) { drift.push(`runtime DIALOGUE_CAST[${speaker}] nie ma roli w cast.json`); continue; }
    const produced = cast.productions?.[role.id]?.files || {};
    for (const [key, file] of Object.entries(entry.files)) {
      if (produced[key] !== file) drift.push(`runtime ${speaker}/${key} = ${file}, cast.json = ${produced[key]}`);
    }
    for (const [key, file] of Object.entries(produced)) {
      if (entry.files[key] !== file) drift.push(`cast.json ${role.id}/${key} = ${file}, runtime = ${entry.files[key]}`);
    }
  }

  const actors = cast.actors.length;
  const roles = cast.roles.length;
  const total = cast.roles.reduce((sum, role) => sum + linesFor(role).length, 0);
  const missing = cast.roles.reduce((sum, role) => sum + missingOnDisk(role).length, 0);
  if (drift.length) {
    console.log(`verify: BŁĄD — ${drift.length} rozjazdów`);
    for (const item of drift) console.log(` - ${item}`);
    process.exit(1);
  }
  console.log(`verify: ok — ${actors} aktorów, ${roles} role, ${total} linii (nagrano ${total - missing}${missing ? `, braki: ${missing} — nagrania nie są w tym checkoutcie` : ''})`);
}

const [command, argument] = process.argv.slice(2);
if (command === 'status') status();
else if (command === 'script') script(argument);
else if (command === 'verify') verify();
else {
  console.log('voice-cast — FIVE VOICES');
  console.log('  node tools/voice-cast.mjs status        kto gra, ile linii, czego brakuje');
  console.log('  node tools/voice-cast.mjs script <rola> tekst do nagrania w voice/scripts/');
  console.log('  node tools/voice-cast.mjs verify        spójność obsady, map i skryptów');
}
