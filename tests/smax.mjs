// Test strony SMAX (wyszukiwarka instrukcji Ford Galaxy / S-MAX).
// Uruchom: `node tests/smax.mjs`.
//
// Test nie wymaga jsdom — sprawdza dane (SMAX/data/guide.js) oraz to, że strona
// SMAX/index.html poprawnie się z nimi spina (import danych, brak zewnętrznych
// zasobów, spójność liczb). Zachowanie UI (wyszukiwanie, analiza problemu)
// jest pokryte przez test w przeglądarce/symulacji DOM; tutaj pilnujemy
// integralności artefaktu, żeby CI wyłapało rozjazd danych i strony.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const dir = path.join(repo, 'SMAX');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const guideSrc = fs.readFileSync(path.join(dir, 'data', 'guide.js'), 'utf8');
const pdfPath = path.join(dir, 'PLPOL_CG3533_GLX_og_200908.pdf');

// --- dane: guide.js eksportuje GUIDE ---
assert.match(guideSrc, /^export const GUIDE = \{/m, 'guide.js musi eksportować GUIDE');
const json = guideSrc.slice(guideSrc.indexOf('export const GUIDE = ') + 'export const GUIDE = '.length).replace(/;\s*$/, '');
const GUIDE = JSON.parse(json);

// --- meta ---
assert.equal(GUIDE.meta.pages, 304, 'instrukcja ma 304 strony PDF');
assert.equal(GUIDE.meta.pdf, 'PLPOL_CG3533_GLX_og_200908.pdf');
assert.ok(GUIDE.meta.title.includes('Ford Galaxy'));
assert.ok(fs.existsSync(pdfPath), 'PDF instrukcji musi leżeć obok strony');
assert.equal(fs.statSync(pdfPath).size, GUIDE.meta.bytes, 'rozmiar PDF w meta musi się zgadzać z plikiem');

// --- zakładki ---
assert.ok(GUIDE.outline.length >= 40, `outline: ${GUIDE.outline.length} rozdziałów`);
for (const ch of GUIDE.outline) {
  assert.ok(ch.t && ch.p >= 3 && ch.p <= 304, `rozdział ${ch.t} ma poprawną stronę`);
  for (const k of ch.c || []) assert.ok(k.t && k.p >= ch.p && k.p <= 304, `podrozdział ${k.t}`);
}

// --- strony ---
assert.equal(GUIDE.pages.length, 294, 'strony 9..302 (294 strony treści)');
const byPdf = new Map(GUIDE.pages.map((p) => [p.pdf, p]));
assert.equal(byPdf.get(9).n, 7, 'PDF 9 = wydrukowana strona 7');
assert.equal(byPdf.get(302).n, 300, 'PDF 302 = wydrukowana strona 300');
let blocks = 0;
let chars = 0;
const kinds = new Set(['h1', 'h2', 'h3', 'p', 'tip', 'w', 'm']);
for (const p of GUIDE.pages) {
  assert.ok(p.n === p.pdf - 2, `strona ${p.pdf}: numer wydrukowany = PDF − 2`);
  assert.ok(p.head, `strona ${p.pdf} ma nagłówek rozdziału`);
  assert.ok(Array.isArray(p.blocks), `strona ${p.pdf} ma bloki`);
  for (const [kind, text] of p.blocks) {
    assert.ok(kinds.has(kind), `nieznany typ bloku ${kind} na stronie ${p.pdf}`);
    assert.ok(typeof text === 'string' && text.trim().length > 0, `pusty blok na stronie ${p.pdf}`);
    blocks++;
    chars += text.length;
  }
}
assert.ok(blocks > 3000, `bloków treści: ${blocks}`);
assert.ok(chars > 300000, `znaków treści: ${chars}`);

// próbka treści: wymiana żarówki, poziom oleju, ciśnienie w oponach
const allText = GUIDE.pages.map((p) => p.blocks.map((b) => b[1]).join(' ')).join(' ');
for (const phrase of ['WYMIANA ŻARÓWKI', 'Sprawdzenie oleju silnikowego', 'ciśnienia powietrza w oponach', 'OSTRZEŻENIE']) {
  assert.ok(allText.includes(phrase), `w danych brak frazy: ${phrase}`);
}
// stopka/rozdział nie może być pusty na stronach ACC (167–172)
for (let pdf = 167; pdf <= 172; pdf++) assert.ok(byPdf.get(pdf).sec, `strona ${pdf} ma nazwę rozdziału`);

// --- komunikaty ---
assert.equal(GUIDE.messages.length, 60, 'tabela komunikatów ma 60 wierszy');
const cats = new Set(GUIDE.messages.map((m) => m.cat));
assert.ok(cats.size >= 17, `kategorii komunikatów: ${cats.size}`);
for (const m of GUIDE.messages) {
  assert.ok(m.msg && m.meaning, 'komunikat ma treść i znaczenie');
  assert.ok(['czerwona', 'żółta', 'brak'].includes(m.lamp), `lampka ${m.lamp}`);
  assert.ok(m.pdf >= 101 && m.pdf <= 108, `komunikat na stronie tabeli: ${m.pdf}`);
  assert.ok(m.n === m.pdf - 2, 'numer wydrukowany komunikatu');
}
const msgs = GUIDE.messages.map((m) => m.msg);
for (const expected of ['Immobiliser active', 'Low battery', 'Transmission overtemperature', 'Check tyre pressures']) {
  assert.ok(msgs.includes(expected), `brak komunikatu: ${expected}`);
}

// --- strona: spięcie z danymi, bez zewnętrznych zasobów ---
assert.match(html, /import \{ GUIDE \} from '\.\/data\/guide\.js'/, 'strona importuje dane z ./data/guide.js');
assert.ok(html.includes('id="q"'), 'jest pole wyszukiwania');
assert.ok(html.includes('id="problem"'), 'jest okno opisu problemu');
assert.ok(html.includes('id="problemForm"'), 'formularz analizy problemu');
assert.ok(html.includes('id="hits"'), 'lista wyników wyszukiwania');
assert.ok(html.includes('id="msgTable"'), 'tabela komunikatów');
assert.ok(html.includes('id="tocGrid"'), 'spis treści');
assert.ok(html.includes('PLPOL_CG3533_GLX_og_200908.pdf'), 'strona linkuje do PDF');
assert.ok(!/https?:\/\/(?!adrianmikigo-cloud\.github\.io\/05\/SMAX\/)[^\s"'<>]+/.test(html.replace(/https:\/\/adrianmikigo-cloud\.github\.io\/05\/SMAX\/[^\s"'<>]+/g, '')),
  'strona nie może ładować zewnętrznych zasobów (poza linkiem do PDF na GitHub Pages)');
assert.ok(!/<link[^>]+href="https?:/.test(html), 'brak zewnętrznych arkuszów stylów');
assert.ok(!/<script[^>]+src="https?:/.test(html), 'brak zewnętrznych skryptów');

// --- linki i identyfikatory ---
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, 'identyfikatory HTML są unikalne');

console.log(`smax: OK — ${GUIDE.pages.length} stron, ${blocks} bloków, ${chars} znaków, ${GUIDE.messages.length} komunikatów, ${GUIDE.outline.length} rozdziałów`);
