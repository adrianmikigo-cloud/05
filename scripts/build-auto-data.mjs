#!/usr/bin/env node
/**
 * AUTO — generator danych strony „AUTO — awarie samochodowe”.
 *
 * Czyta otwarte źródła i zapisuje pliki do AUTO/data/:
 *
 *   1. OBDex (foerbsnavi/OBDex, dane CC0 1.0) — 9 533 kody generyczne OBD-II.
 *      Źródło: katalog obdex/data/generic/*.yaml (podany jako --obdex <dir>).
 *      Na wyjściu: data/codes-<rodzina>.json.gz (7 plików) + data/index.json
 *      + data/symptoms.json.gz (indeks 16 465 objawów OBDex → kody).
 *
 *   2. Automotive Faults Dataset (Zenodo 15626055, CC BY 4.0) —
 *      AUTO/source/automotive_faults_aktc_obike_et_al.json (99 rekordów).
 *      Na wyjściu: data/faults.js (polski + oryginał angielski w każdym wpisie).
 *      Cztery schematy blokowe z tego samego rekordu Zenodo:
 *      AUTO/source/flowcharts/*.png + AUTO/source/flowcharts.json (drzewa PL/EN)
 *      → data/flowcharts.js + data/flowcharts/*.png.
 *
 *   3. anetesa/obd2-fault-codes (CC BY 4.0) — 298 najczęstszych kodów z nazwami
 *      polskimi i pilnością; AUTO/source/obd2-fault-codes.json (1:1 z repo)
 *      → data/codes-pl.json.
 *
 * Użycie:
 *   node scripts/build-auto-data.mjs [--obdex <katalog obdex>]
 *
 * Skrypt nie wymaga sieci — źródła leżą lokalnie:
 *   /tmp/obdbuild/obdex  (kopia foerbsnavi/OBDex, commit w data/index.json)
 *   AUTO/source/automotive_faults_aktc_obike_et_al.json (kopia 1:1 z Zenodo)
 *   AUTO/source/flowcharts.json + AUTO/source/flowcharts/*.png (Zenodo, 1:1)
 *   AUTO/source/obd2-fault-codes.json (1:1 z anetesa/obd2-fault-codes)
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
const AIELM_COMMIT = '8de5d09e97a08671f6c7295f4fcc8bb0d556733e';
const AIELM_LICENSE = 'CC-BY-4.0';
const AIELM_URL = 'https://github.com/anetesa/obd2-fault-codes';
const AIELM_ATTRIBUTION = 'Fault code names: AI ELM (aielm.online), CC BY 4.0';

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
// 4. anetesa/obd2-fault-codes → data/codes-pl.json (nazwy PL + pilność)
// --------------------------------------------------------------------------
function buildPlNames() {
  const src = JSON.parse(fs.readFileSync(path.join(auto, 'source', 'obd2-fault-codes.json'), 'utf8'));
  const arr = Array.isArray(src) ? src : src.codes;
  if (!Array.isArray(arr) || arr.length !== 298) throw new Error('obd2-fault-codes.json: oczekiwano 298 kodów, jest ' + (arr?.length));
  const codes = {};
  for (const c of arr) {
    if (!c.code || !c.names?.pl || !c.names?.en) throw new Error('obd2-fault-codes.json: brak pól w ' + JSON.stringify(c).slice(0, 80));
    codes[c.code] = { pl: c.names.pl, sev: c.severity || 'medium', sys: c.system || '' };
  }
  if (Object.keys(codes).length !== 298) throw new Error('obd2-fault-codes.json: duplikaty kodów');
  const data = {
    meta: {
      source: 'anetesa/obd2-fault-codes (AI ELM)',
      url: AIELM_URL,
      commit: AIELM_COMMIT,
      license: AIELM_LICENSE,
      attribution: AIELM_ATTRIBUTION,
      codes: arr.length,
      sev: 'low = można jechać, naprawa gdy będzie czas; medium = jechać spokojnie i sprawdzić wkrótce; high = lepiej nie jechać (najwyżej do najbliższego warsztatu)',
      note: 'Polskie nazwy kodów i pilność z katalogu AI ELM (aielm.online). Nie łączone z OBDex — osobny plik.',
    },
    codes,
  };
  const js = '// Wygenerowane przez scripts/build-auto-data.mjs — nie edytuj ręcznie.\n' +
    '// Źródło: ' + data.meta.source + ' (' + AIELM_URL + '), ' + AIELM_ATTRIBUTION + '.\n' +
    'export const CODES_PL = ' + JSON.stringify(data) + ';\n';
  fs.writeFileSync(path.join(outDir, 'codes-pl.js'), js, 'utf8');
  return { codes: arr.length, bytes: Buffer.byteLength(js) };
}

// --------------------------------------------------------------------------
// 5. Schematy blokowe z Zenodo → data/flowcharts.js + data/flowcharts/*.png
// --------------------------------------------------------------------------
function buildFlowcharts() {
  const src = JSON.parse(fs.readFileSync(path.join(auto, 'source', 'flowcharts.json'), 'utf8'));
  if (!Array.isArray(src.charts) || src.charts.length !== 4) throw new Error('flowcharts.json: oczekiwano 4 schematów');
  const outPng = path.join(outDir, 'flowcharts');
  fs.mkdirSync(outPng, { recursive: true });
  const crypto = require('node:crypto');
  const charts = [];
  let actions = 0;
  let leaves = 0;
  // węzeł: { a:[en,pl], ok? } albo { q:[en,pl], br:[{ l:[en,pl], q } | { l:[en,pl], a, ok? }] }
  const checkNode = (node, depth) => {
    if (Array.isArray(node.a)) {
      if (node.a.length !== 2 || !node.a[0] || !node.a[1]) throw new Error('flowcharts: zły liść ' + JSON.stringify(node).slice(0, 60));
      actions++; if (node.ok) leaves++;
      if (node.q) throw new Error('flowcharts: liść z q');
      return;
    }
    if (!Array.isArray(node.q) || node.q.length !== 2) throw new Error('flowcharts: złe pytanie ' + JSON.stringify(node).slice(0, 60));
    if (!Array.isArray(node.br) || node.br.length < 2) throw new Error('flowcharts: pytanie "' + node.q[0] + '" bez 2 gałęzi');
    for (const b of node.br) {
      if (!Array.isArray(b.l) || b.l.length !== 2) throw new Error('flowcharts: zła etykieta gałęzi');
      if (b.a) checkNode({ a: b.a, ok: b.ok }, depth + 1);
      else if (b.q) checkNode(b.q, depth + 1);
      else throw new Error('flowcharts: gałąź bez q/a');
    }
  };
  for (const c of src.charts) {
    const from = path.join(auto, 'source', 'flowcharts', c.png);
    const buf = fs.readFileSync(from);
    if (buf.length !== c.bytes) throw new Error(`flowcharts: ${c.png} ma ${buf.length} B, oczekiwano ${c.bytes}`);
    const md5 = crypto.createHash('md5').update(buf).digest('hex');
    if (md5 !== c.md5) throw new Error(`flowcharts: ${c.png} md5 ${md5} ≠ ${c.md5}`);
    if (buf.slice(1, 4).toString() !== 'PNG') throw new Error(`flowcharts: ${c.png} to nie PNG`);
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (c.w && (w !== c.w || h !== c.h)) throw new Error(`flowcharts: ${c.png} ma ${w}x${h}, oczekiwano ${c.w}x${c.h}`);
    fs.writeFileSync(path.join(outPng, c.png), buf);
    if (!Array.isArray(c.branches) || !c.branches.length) throw new Error('flowcharts: ' + c.id + ' bez gałęzi');
    for (const b of c.branches) {
      // gałąź: { l:[en,pl], q } (pytanie), { l:[en,pl], a, ok? } (koniec) albo { q } bez etykiety (start od pytania)
      const hasLabel = b.l != null;
      if (hasLabel && (!Array.isArray(b.l) || b.l.length !== 2 || !b.l[0] || !b.l[1])) throw new Error('flowcharts: ' + c.id + ': zła etykieta gałęzi');
      if (b.q) checkNode(b.q, 1);
      else if (b.a) checkNode({ a: b.a, ok: b.ok }, 1);
      else if (!hasLabel) throw new Error('flowcharts: ' + c.id + ': gałąź bez treści');
    }
    charts.push({ id: c.id, nav: c.nav || c.titlePl, png: c.png, md5: c.md5, bytes: c.bytes, w: c.w, h: c.h, titleEn: c.titleEn, titlePl: c.titlePl, branches: c.branches });
  }
  const data = {
    meta: {
      source: src.meta.source,
      author: src.meta.author,
      doi: src.meta.doi,
      license: src.meta.license,
      charts: charts.length,
      note: src.meta.note,
    },
    charts,
  };
  const js = '// Wygenerowane przez scripts/build-auto-data.mjs — nie edytuj ręcznie.\n' +
    '// Źródło schematów: Automotive Faults Dataset, ' + data.meta.author + ', ' + ZENODO_DOI + ', ' + ZENODO_LICENSE + '.\n' +
    '// Drzewa decyzyjne: etykiety EN z diagramów, tłumaczenie PL własne (AUTO/source/flowcharts.json).\n' +
    'export const FLOWCHARTS = ' + JSON.stringify(data) + ';\n';
  fs.writeFileSync(path.join(outDir, 'flowcharts.js'), js, 'utf8');
  // PNG do artefaktu: AUTO/data/flowcharts/*.png — sprawdź ścieżkę w stosunku do strony
  return { charts: charts.length, leaves, actions, bytes: Buffer.byteLength(js), pngs: charts.map((c) => c.png) };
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
  const symMap = new Map(); // objaw EN (dosłownie z OBDex) → Set kodów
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
      for (const x of c.symptoms || []) {
        const s = x.en || '';
        if (!s) continue;
        if (!symMap.has(s)) symMap.set(s, new Set());
        symMap.get(s).add(c.code);
      }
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

  // indeks objawów: [objaw EN, [kody...]] — od najczęstszego; 16 465 objawów, 26 762 powiązań
  const symList = [...symMap.entries()]
    .map(([s, set]) => [s, [...set].sort()])
    .sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  // polskie nazwy 126 najczęstszych objawów (tłumaczenie własne) — reszta po angielsku
  const symPl = JSON.parse(fs.readFileSync(path.join(auto, 'source', 'pl', 'symptoms-top.json'), 'utf8'));
  delete symPl._note;
  const top126 = symList.slice(0, 126).map((x) => x[0]);
  const plMissing = top126.filter((s) => !symPl[s]);
  if (plMissing.length) throw new Error('Brak polskiej nazwy objawu: ' + plMissing.slice(0, 3).join(' | '));
  const symDoc = {
    meta: {
      source: 'foerbsnavi/OBDex',
      url: 'https://github.com/foerbsnavi/OBDex',
      commit: OBDEX_COMMIT,
      license: OBDEX_LICENSE,
      attribution: 'OBD-II code data: obdex (https://github.com/foerbsnavi/obdex), CC0-1.0',
      symptoms: symList.length,
      links: symList.reduce((a, x) => a + x[1].length, 0),
      codes: new Set(symList.flatMap((x) => x[1])).size,
      pl: Object.keys(symPl).length,
      note: 'Objawy dosłownie z OBDex (pole symptoms każdego kodu) → kody OBD-II, które je mają. [objaw EN, [kody...]] od najczęstszego; nazwy PL 126 najczęstszych objawów w polach pl (ten sam indeks).',
    },
    pl: symPl, // objaw EN → nazwa PL (tylko top 126)
    list: symList,
  };
  const symGz = zlib.gzipSync(JSON.stringify(symDoc), { level: 9 });
  fs.writeFileSync(path.join(outDir, 'symptoms.json.gz'), symGz);
  return {
    codes: all.length,
    families: famsOut,
    indexBytes: Buffer.byteLength(JSON.stringify(idx)),
    symptoms: { count: symList.length, links: symDoc.meta.links, pl: symDoc.meta.pl, gzBytes: symGz.length },
  };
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
const pl = buildPlNames();
const fc = buildFlowcharts();
console.log(`AUTO: faults ${f.records} rekordów (${(f.bytes / 1024).toFixed(0)} KB), kody ${c.codes} w ${Object.keys(c.families).length} rodzinach, projekty ${p.projects}`);
console.log(`  objawy: ${c.symptoms.count} objawów, ${c.symptoms.links} powiązań → ${(c.symptoms.gzBytes / 1024).toFixed(0)} KB gz`);
console.log(`  nazwy PL: ${pl.codes} kodów (${(pl.bytes / 1024).toFixed(0)} KB), schematy: ${fc.charts} (${fc.actions} kroków, ${fc.leaves} wyników „nic więcej nie trzeba”)`);
for (const [fam, s] of Object.entries(c.families)) console.log(`  ${fam}: ${s.codes} kodów, ${(s.rawBytes / 1024).toFixed(0)} KB → ${(s.gzBytes / 1024).toFixed(0)} KB gz`);
