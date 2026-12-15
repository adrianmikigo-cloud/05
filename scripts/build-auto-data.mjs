#!/usr/bin/env node
/**
 * AUTO — generator danych strony „AUTO — awarie samochodowe”.
 *
 * Czyta dwa otwarte źródła i zapisuje pliki do AUTO/data/:
 *
 *   1. OBDex (foerbsnavi/OBDex, dane CC0 1.0) — 9 533 kody generyczne OBD-II.
 *      Źródło: katalog obdex/data/generic/*.yaml (podany jako --obdex <dir>).
 *      Na wyjściu: data/codes-<rodzina>.json.gz (7 plików) + data/index.json.
 *
 *   2. Automotive Faults Dataset (Zenodo 15626055, CC BY 4.0) —
 *      AUTO/source/automotive_faults_aktc_obike_et_al.json (99 rekordów).
 *      Na wyjściu: data/faults.js (polski + oryginał angielski w każdym wpisie).
 *
 * Użycie:
 *   node scripts/build-auto-data.mjs [--obdex <katalog obdex>]
 *
 * Skrypt nie wymaga sieci — oba źródła leżą lokalnie:
 *   /tmp/obdbuild/obdex  (kopia foerbsnavi/OBDex, commit w data/index.json)
 *   AUTO/source/automotive_faults_aktc_obike_et_al.json (kopia 1:1 z Zenodo)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const auto = path.join(repo, 'AUTO');
const outDir = path.join(auto, 'data');

const OBDEX_COMMIT = '9ba1ffa095f3140d9e21b985b322ddea3134bb60';
const OBDEX_LICENSE = 'CC0-1.0 (dane), MIT (kod)';
const ZENODO_DOI = '10.5281/zenodo.15626055';
const ZENODO_LICENSE = 'CC-BY-4.0';

function parseArgs(argv) {
  const args = { obdex: '/tmp/obdbuild/obdex' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--obdex') args.obdex = argv[++i];
    else if (argv[i].startsWith('--obdex=')) args.obdex = argv[i].slice('--obdex='.length);
  }
  return args;
}

// yaml jest tylko w katalogu roboczym /tmp/obdbuild/node_modules (devDependency w OBDex)
async function loadYaml() {
  const candidates = [
    '/tmp/obdbuild/node_modules/yaml/dist/index.js',
    path.join(process.cwd(), 'node_modules/yaml/dist/index.js'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return (await import(c)).parse;
  }
  throw new Error('Brak pakietu "yaml" (npm i yaml w katalogu roboczym albo w repo).');
}

// --------------------------------------------------------------------------
// Słowniki polskie dla datasetu Zenodo (99 rekordów)
// --------------------------------------------------------------------------
const PL_CATS = {
  'ABS System': 'ABS i hamulce',
  'Air Conditioning System': 'Klimatyzacja i ogrzewanie',
  'Cooling System': 'Układ chłodzenia',
  'Drivetrain': 'Napęd',
  'Electrical System': 'Elektryka',
  'Emissions System': 'Wydech i emisja spalin',
  'Engine Components': 'Silnik — podzespoły',
  'Steering': 'Układ kierowniczy',
  'Engine Compartment': 'Komora silnika',
  'Fuel System': 'Układ paliwowy',
  'Liquid Systems': 'Płyny i zbiorniki',
  'Transmission': 'Skrzynia biegów',
  'Wheels & Tires': 'Koła i opony',
};

const PL = {
  cats: PL_CATS,
  subs: JSON.parse(fs.readFileSync(path.join(auto, 'source', 'pl', 'cats-subs.json'), 'utf8')).subs,
  symptoms: JSON.parse(fs.readFileSync(path.join(auto, 'source', 'pl', 'symptoms.json'), 'utf8')),
  steps: JSON.parse(fs.readFileSync(path.join(auto, 'source', 'pl', 'steps.json'), 'utf8')),
  results: JSON.parse(fs.readFileSync(path.join(auto, 'source', 'pl', 'results.json'), 'utf8')),
};

// --------------------------------------------------------------------------
// 1. Dataset awarii → data/faults.js
// --------------------------------------------------------------------------
function buildFaults() {
  const src = JSON.parse(fs.readFileSync(path.join(auto, 'source', 'automotive_faults_aktc_obike_et_al.json'), 'utf8'));
  const codeOfCat = {};
  Object.keys(PL_CATS).forEach((en, i) => { codeOfCat[en] = i; });
  const records = src.map((r) => ({
    cat: codeOfCat[r.category],
    sub: r.subcategory,
    subPl: PL.subs[r.subcategory] || r.subcategory,
    sym: r.symptoms,
    symPl: r.symptoms.map((s) => PL.symptoms[s] || s),
    steps: r.diagnosis_steps.map((st) => ({
      s: st.step,
      sPl: PL.steps[st.step] || st.step,
      r: st.result,
      rPl: st.result.map((x) => PL.results[x] || x),
    })),
  }));
  // kontrola kompletności tłumaczeń
  const miss = { sub: [], sym: [], step: [], res: [] };
  for (const r of src) {
    if (!PL.subs[r.subcategory]) miss.sub.push(r.subcategory);
    for (const s of r.symptoms) if (!PL.symptoms[s]) miss.sym.push(s);
    for (const st of r.diagnosis_steps) {
      if (!PL.steps[st.step]) miss.step.push(st.step);
      for (const x of st.result) if (!PL.results[x]) miss.res.push(x);
    }
  }
  for (const [k, v] of Object.entries(miss)) {
    if (v.length) throw new Error(`Brak tłumaczenia (${k}): ${[...new Set(v)].slice(0, 5).join(' | ')}`);
  }
  const data = {
    meta: {
      source: 'Automotive Faults Dataset for Diagnostic and Maintenance Systems',
      author: 'Peter Obike (2025)',
      doi: ZENODO_DOI,
      license: ZENODO_LICENSE,
      records: records.length,
      categories: Object.keys(PL_CATS).length,
      symptoms: new Set(src.flatMap((r) => r.symptoms)).size,
      steps: new Set(src.flatMap((r) => r.diagnosis_steps.map((s) => s.step))).size,
      results: new Set(src.flatMap((r) => r.diagnosis_steps.flatMap((s) => s.result))).size,
      note: 'Kroki diagnostyczne w języku polskim są tłumaczeniem oryginału angielskiego; oryginał w polach sym/s/steps.r.',
    },
    cats: Object.keys(PL_CATS).map((k) => ({ en: k, pl: PL_CATS[k] })),
    records,
  };
  const js = '// Wygenerowane przez scripts/build-auto-data.mjs — nie edytuj ręcznie.\n' +
    '// Źródło: ' + data.meta.source + ', ' + data.meta.author + ', ' + ZENODO_DOI + ', ' + ZENODO_LICENSE + '.\n' +
    'export const FAULTS = ' + JSON.stringify(data) + ';\n';
  fs.writeFileSync(path.join(outDir, 'faults.js'), js, 'utf8');
  return { records: records.length, bytes: Buffer.byteLength(js) };
}

// --------------------------------------------------------------------------
// 2. OBDex → data/codes-<rodzina>.json.gz + data/index.json
// --------------------------------------------------------------------------
async function buildCodes(obdexDir) {
  const parse = await loadYaml();
  const genDir = path.join(obdexDir, 'data', 'generic');
  const files = fs.readdirSync(genDir).filter((f) => f.endsWith('.yaml')).sort();
  const all = [];
  const famStats = {};
  for (const f of files) {
    const arr = parse(fs.readFileSync(path.join(genDir, f), 'utf8')) || [];
    const fam = f.slice(0, 2);
    famStats[fam] = arr.length;
    for (const c of arr) all.push(c);
  }
  all.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));

  const LIK = { high: 2, medium: 1, low: 0 };
  const DIFF = ['easy', 'medium', 'hard', 'shop_only'];
  const fams = {};
  for (const c of all) (fams[c.code.slice(0, 2)] = fams[c.code.slice(0, 2)] || []).push(c);

  const famsOut = {};
  const index = [];
  for (const fam of Object.keys(fams).sort()) {
    const list = fams[fam];
    const causes = [];
    const cIdx = new Map();
    const syms = [];
    const sIdx = new Map();
    const comps = [];
    const kIdx = new Map();
    const pool = (arr, idx, val) => {
      if (!idx.has(val)) { idx.set(val, arr.length); arr.push(val); }
      return idx.get(val);
    };
    const rows = {};
    for (const c of list) {
      const row = [c.title?.en || ''];
      row.push(c.description?.en || '');
      const cl = (c.common_causes || []).map((x) => [LIK[x.likelihood] ?? 0, pool(causes, cIdx, x.label?.en || '')]);
      row.push(cl);
      row.push((c.symptoms || []).map((x) => pool(syms, sIdx, x.en || '')));
      if (c.repair) {
        row.push([
          Math.max(0, DIFF.indexOf(c.repair.difficulty || 'medium')),
          c.repair.diy_possible ? 1 : 0,
          c.repair.estimated_cost_eur || null,
          c.repair.estimated_hours || null,
        ]);
      } else {
        row.push(null);
      }
      let fl = 0;
      if (c.flags?.mil) fl |= 1;
      if (c.flags?.emissions_relevant) fl |= 2;
      if (c.flags?.drive_cycle_required) fl |= 4;
      if (c.flags?.limp_mode_possible) fl |= 8;
      row.push(fl);
      if ((c.related_codes || []).length) row.push(c.related_codes);
      if ((c.affected_components || []).length) row.push(c.affected_components.map((x) => pool(comps, kIdx, x)));
      rows[c.code] = row;
      index.push([c.code, c.title?.en || '', c.code.slice(0, 2), c.category || 'powertrain']);
    }
    const doc = { fam, causes, syms, comps, rows };
    const raw = JSON.stringify(doc);
    const gz = zlib.gzipSync(raw, { level: 9 });
    fs.writeFileSync(path.join(outDir, `codes-${fam}.json.gz`), gz);
    famsOut[fam] = { codes: list.length, rawBytes: Buffer.byteLength(raw), gzBytes: gz.length };
  }
  const idx = {
    meta: {
      source: 'foerbsnavi/OBDex',
      url: 'https://github.com/foerbsnavi/OBDex',
      commit: OBDEX_COMMIT,
      license: OBDEX_LICENSE,
      codes: all.length,
      families: famStats,
      generated: new Date().toISOString().slice(0, 10),
      attribution: 'OBD-II code data: obdex (https://github.com/foerbsnavi/obdex), CC0-1.0',
      note: 'Kody generyczne SAE J2012 (P0/P2/P3/B0/C0/U0/U3). Opisy po angielsku; interfejs po polsku.',
    },
    families: Object.fromEntries(Object.keys(fams).sort().map((f) => [f, { codes: fams[f].length, file: `codes-${f}.json.gz` }])),
    index,
  };
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(idx), 'utf8');
  return { codes: all.length, families: famsOut, indexBytes: Buffer.byteLength(JSON.stringify(idx)) };
}

// --------------------------------------------------------------------------
// 3. Rejestr projektów (AUTO/PROJEKTY.md) — statyczne dane do strony
// --------------------------------------------------------------------------
function buildProjects() {
  const projects = JSON.parse(fs.readFileSync(path.join(auto, 'projects.json'), 'utf8'));
  const js = '// Katalog projektów — źródło: AUTO/projects.json (ręcznie sprawdzane wpisy).\n' +
    'export const PROJECTS = ' + JSON.stringify(projects) + ';\n';
  fs.writeFileSync(path.join(outDir, 'projects.js'), js, 'utf8');
  return { projects: projects.items.length, bytes: Buffer.byteLength(js) };
}

const args = parseArgs(process.argv.slice(2));
fs.mkdirSync(outDir, { recursive: true });
const f = buildFaults();
const c = await buildCodes(args.obdex);
const p = buildProjects();
console.log(`AUTO: faults ${f.records} rekordów (${(f.bytes / 1024).toFixed(0)} KB), kody ${c.codes} w ${Object.keys(c.families).length} rodzinach, projekty ${p.projects}`);
for (const [fam, s] of Object.entries(c.families)) console.log(`  ${fam}: ${s.codes} kodów, ${(s.rawBytes / 1024).toFixed(0)} KB → ${(s.gzBytes / 1024).toFixed(0)} KB gz`);
