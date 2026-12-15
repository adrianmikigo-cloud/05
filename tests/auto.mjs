// Test strony AUTO (awarie samochodowe: kody OBD-II, objaw → kroki, jak działa auto).
// Uruchom: `node tests/auto.mjs`.
//
// Test nie wymaga jsdom ani sieci — sprawdza dane (AUTO/data/*) oraz to, że strona
// AUTO/index.html poprawnie się z nimi spina. Zachowanie UI jest pokryte testem
// w przeglądarce/symulacji DOM; tutaj pilnujemy integralności artefaktu.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const dir = path.join(repo, 'AUTO');
const dataDir = path.join(dir, 'data');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

// --- kody OBD-II: indeks + rodziny .json.gz ---
const index = JSON.parse(fs.readFileSync(path.join(dataDir, 'index.json'), 'utf8'));
assert.equal(index.meta.codes, 9533, 'indeks ma 9533 kody OBD-II');
assert.equal(index.meta.source, 'foerbsnavi/OBDex');
assert.match(index.meta.commit, /^[0-9a-f]{40}$/, 'commit OBDex w meta');
assert.match(index.meta.license, /CC0/, 'licencja danych OBDex to CC0');
assert.equal(index.index.length, 9533, 'indeks kodów ma 9533 pozycji');
const fams = Object.keys(index.families);
assert.deepEqual(fams.slice().sort(), ['B0', 'C0', 'P0', 'P2', 'P3', 'U0', 'U3'], '7 rodzin kodów');
let sum = 0;
const seen = new Set();
for (const fam of fams) {
  const meta = index.families[fam];
  sum += meta.codes;
  const gz = fs.readFileSync(path.join(dataDir, meta.file));
  assert.equal(gz[0], 0x1f, `${meta.file} jest gzipem`);
  assert.equal(gz[1], 0x8b, `${meta.file} jest gzipem`);
  const doc = JSON.parse(zlib.gunzipSync(gz).toString('utf8'));
  assert.equal(doc.fam, fam, `${meta.file}: rodzina`);
  const codes = Object.keys(doc.rows);
  assert.equal(codes.length, meta.codes, `${fam}: liczba kodów w pliku = indeks (${meta.codes})`);
  // każdy wiersz: [title, desc, causes, symptoms, repair, flags, (related), (components)]
  for (const code of codes) {
    assert.ok(!seen.has(code), `kod ${code} tylko raz`);
    seen.add(code);
    assert.match(code, /^[PBCU][0-9A-F]{4}$/, `format kodu ${code}`);
    assert.equal(code.slice(0, 2), fam, `kod ${code} należy do rodziny ${fam}`);
    const row = doc.rows[code];
    assert.ok(Array.isArray(row) && row.length >= 6, `${code}: wiersz danych`);
    const [title, desc, causes, syms, repair, flags] = row;
    assert.ok(typeof title === 'string' && title.length > 2, `${code}: tytuł`);
    assert.ok(typeof desc === 'string' && desc.length > 20, `${code}: opis`);
    assert.ok(Array.isArray(causes), `${code}: przyczyny`);
    for (const [lik, ci] of causes) {
      assert.ok([0, 1, 2].includes(lik), `${code}: prawdopodobieństwo przyczyny`);
      assert.ok(typeof doc.causes[ci] === 'string' && doc.causes[ci].length > 2, `${code}: etykieta przyczyny`);
    }
    assert.ok(Array.isArray(syms), `${code}: objawy`);
    for (const si of syms) assert.ok(typeof doc.syms[si] === 'string', `${code}: etykieta objawu`);
    assert.ok(repair === null || (Array.isArray(repair) && repair.length === 4), `${code}: naprawa`);
    if (repair) {
      assert.ok(Number.isInteger(repair[0]) && repair[0] >= 0 && repair[0] <= 4, `${code}: trudność`);
      assert.ok(repair[1] === 0 || repair[1] === 1, `${code}: DIY`);
    }
    assert.ok(Number.isInteger(flags) && flags >= 0 && flags <= 15, `${code}: flagi`);
    for (const extra of row.slice(6)) {
      if (!Array.isArray(extra)) continue;
      for (const x of extra) {
        if (typeof x === 'number') assert.ok(typeof doc.comps[x] === 'string', `${code}: podzespół`);
        else assert.match(x, /^[PBCU][0-9A-F]{4}$/, `${code}: powiązany kod ${x}`);
      }
    }
  }
}
assert.equal(sum, 9533, 'suma kodów w rodzinach = 9533');
assert.equal(seen.size, 9533, 'unikalne kody = 9533');
// indeks [code, title, fam, cat] — spójny z plikami
const idxMap = new Map(index.index.map((x) => [x[0], x]));
assert.equal(idxMap.size, 9533);
for (const sample of ['P0420', 'P0128', 'P0171', 'P0217', 'U0001', 'B0001', 'C0035']) {
  const it = idxMap.get(sample);
  assert.ok(it, `w indeksie jest ${sample}`);
  assert.equal(it.length, 4, `${sample}: 4 pola w indeksie`);
}
// próbka treści: P0128 = termostat
{
  const doc = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dataDir, 'codes-P0.json.gz'))).toString('utf8'));
  const row = doc.rows.P0128;
  assert.match(row[0], /Coolant Thermostat/i, 'P0128: tytuł o termostacie');
  assert.ok(row[2].some(([, ci]) => /Thermostat/i.test(doc.causes[ci])), 'P0128: przyczyna o termostacie');
  assert.ok(row[4] && row[4][2] && row[4][2][0] > 0, 'P0128: koszt naprawy w €');
}

// --- awarie z Zenodo: faults.js ---
const faultsSrc = fs.readFileSync(path.join(dataDir, 'faults.js'), 'utf8');
assert.match(faultsSrc, /^export const FAULTS = \{/m, 'faults.js eksportuje FAULTS');
const FAULTS = JSON.parse(faultsSrc.slice(faultsSrc.indexOf('export const FAULTS = ') + 'export const FAULTS = '.length).replace(/;\s*$/, ''));
assert.equal(FAULTS.records.length, 99, '99 przypadków awarii');
assert.equal(FAULTS.cats.length, 13, '13 układów auta');
assert.equal(FAULTS.meta.doi, '10.5281/zenodo.15626055');
assert.match(FAULTS.meta.license, /CC-BY-4\.0/);
let syms = 0;
let steps = 0;
let results = 0;
for (const r of FAULTS.records) {
  assert.ok(FAULTS.cats[r.cat], `rekord ${r.sub}: kategoria`);
  assert.ok(r.sub && r.subPl && r.subPl !== r.sub, `rekord ${r.sub}: polska nazwa`);
  assert.equal(r.sym.length, r.symPl.length, `rekord ${r.sub}: objawy PL = EN`);
  assert.ok(r.sym.length >= 1, `rekord ${r.sub}: ma objawy`);
  for (const s of r.symPl) assert.ok(s.length > 3 && /[ąćęłńóśźż]|[a-z]/i.test(s), `rekord ${r.sub}: objaw PL`);
  assert.ok(r.steps.length >= 1, `rekord ${r.sub}: ma kroki`);
  syms += r.sym.length;
  for (const st of r.steps) {
    assert.ok(st.s && st.sPl && st.sPl !== st.s, `rekord ${r.sub}: krok PL`);
    assert.equal(st.r.length, st.rPl.length, `rekord ${r.sub}: wyniki PL = EN`);
    assert.equal(st.r.length, 2, `rekord ${r.sub}: dwa możliwe wyniki`);
    steps++;
    results += st.r.length;
  }
}
assert.equal(syms, 196, '196 objawów w rekordach');
assert.equal(steps, 198, '198 kroków diagnozy');
assert.equal(results, 396, '396 wyników');
// rekord chłodzenia z polskim opisem
{
  const cool = FAULTS.records.find((r) => r.sub === 'Coolant Leak Diagnosis');
  assert.ok(cool, 'jest rekord diagnozy wycieku płynu chłodzącego');
  assert.ok(/wyciek/i.test(cool.subPl) || /płyn/i.test(cool.subPl), 'polska nazwa rekordu chłodzenia');
  assert.ok(cool.steps.some((s) => /próbę ciśnieniową/i.test(s.sPl)), 'krok: próba ciśnieniowa po polsku');
}

// --- katalog projektów: projects.js ---
const projSrc = fs.readFileSync(path.join(dataDir, 'projects.js'), 'utf8');
assert.match(projSrc, /^export const PROJECTS = \{/m, 'projects.js eksportuje PROJECTS');
const PROJECTS = JSON.parse(projSrc.slice(projSrc.indexOf('export const PROJECTS = ') + 'export const PROJECTS = '.length).replace(/;\s*$/, ''));
assert.ok(PROJECTS.items.length >= 15, `katalog projektów: ${PROJECTS.items.length}`);
const catIds = new Set(PROJECTS.categories.map((c) => c.id));
for (const p of PROJECTS.items) {
  assert.ok(p.name && p.what && p.note && p.inAuto, `projekt ${p.id || p.name}: komplet pól`);
  assert.match(p.url, /^https:\/\//, `projekt ${p.name}: adres https`);
  assert.ok(catIds.has(p.cat), `projekt ${p.name}: kategoria ${p.cat}`);
  assert.ok(p.license && p.license.length > 1, `projekt ${p.name}: licencja`);
}
assert.ok(PROJECTS.items.some((p) => p.url.includes('foerbsnavi/OBDex')), 'w katalogu jest OBDex');
assert.ok(PROJECTS.items.some((p) => p.url.includes('zenodo.org/records/15626055')), 'w katalogu jest dataset Zenodo');

// --- źródło: kopia datasetu 1:1 z Zenodo ---
const srcPath = path.join(dir, 'source', 'automotive_faults_aktc_obike_et_al.json');
const src = fs.readFileSync(srcPath);
assert.equal(src.length, 61270, 'oryginał datasetu ma 61 270 B');
const srcJson = JSON.parse(src.toString('utf8'));
assert.equal(srcJson.length, 99, 'oryginał datasetu ma 99 rekordów');

// --- strona: spięcie z danymi, brak zewnętrznych zasobów ---
for (const marker of ['./data/faults.js', './data/projects.js', './data/index.json', "'./data/codes-'", '.json.gz']) {
  assert.ok(html.includes(marker), `strona odwołuje się do ${marker}`);
}
assert.ok(html.includes('id="codeQ"'), 'pole wyszukiwania kodów');
assert.ok(html.includes('id="faultQ"'), 'pole wyszukiwania awarii');
assert.ok(html.includes('id="projQ"'), 'pole wyszukiwania projektów');
assert.ok(html.includes('id="howList"'), 'sekcja „jak działa”');
assert.match(html, /DecompressionStream/, 'strona rozpakowuje .gz w przeglądarce');
assert.ok(!/<link[^>]+href="https?:/.test(html), 'brak zewnętrznych arkuszy stylów');
assert.ok(!/<script[^>]+src="https?:/.test(html), 'brak zewnętrznych skryptów');
const ext = [...html.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map((m) => m[0]).filter((u) => !/^https:\/\/(github\.com\/foerbsnavi\/OBDex|zenodo\.org\/records\/15626055)/.test(u));
assert.deepEqual(ext, [], 'poza linkami do źródeł brak zewnętrznych adresów: ' + ext.join(', '));
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, 'identyfikatory HTML są unikalne');

console.log(`auto: OK — ${index.meta.codes} kodów w ${fams.length} rodzinach, ${FAULTS.records.length} przypadków (${steps} kroków), ${PROJECTS.items.length} projektów`);
