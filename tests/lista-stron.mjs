// Test indeksu LISTA STRON; uruchom: `node tests/lista-stron.mjs`.
// Buduje mały, sztuczny artefakt Pages i sprawdza, że skrypt:
//  - znajduje wszystkie strony HTML (także zagnieżdżone i wersje językowe),
//  - pomija strony błędu 404,
//  - czyta <title> / meta description i normalizuje przekierowania,
//  - buduje linki względne (../) poprawne z katalogu /lista-stron/,
//  - zapisuje manifest.json zgodny z listą na stronie.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const script = path.join(repo, 'scripts', 'build-page-list.mjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lista-stron-'));

const write = (rel, content) => {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
};
const page = (title, description = '') =>
  `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${title}</title>` +
  (description ? `<meta name="description" content="${description}">` : '') +
  `</head><body><h1>${title}</h1></body></html>`;

try {
  // Strona główna artefaktu + stara struktura WARSAW.
  write('index.html', page('WARSAW FIVE — projekty', 'Strona główna'));
  write('warsaw-map/index.html', page('WARSAW MAP — atlas', 'Mapa Warszawy'));
  write('warsaw-map/miejsce/lazienki/index.html', page('Łazienki Królewskie — Warszawa · WARSAW MAP', 'Park'));
  write('warsaw-map/miejsce/zoo/index.html', page('Ogród Zoologiczny — Warszawa · WARSAW MAP', 'ZOO'));
  write('warsaw-map/admin.html', page('WARSAW MAP — panel administracyjny'));

  // Nowe projekty: przekierowanie + wersje językowe + podstrony Astro.
  write(
    'QUBA/index.html',
    '<!doctype html><html><head><title>Redirecting to /05/QUBA/pl/</title>' +
      '<meta http-equiv="refresh" content="0;url=/05/QUBA/pl/"></head><body></body></html>',
  );
  write('QUBA/pl/index.html', page('QUBA — forma, która zostaje w ruchu', 'Niezależne studio wizualne'));
  write('QUBA/pl/projekt/nova/index.html', page('NOVA — rebranding — QUBA', 'Nowa tożsamość'));
  write('QUBA/pl/projekt/kinetic/index.html', page('Kinetic — motion graphics — QUBA', 'Intro'));
  write('QUBA/en/projekt/kinetic/index.html', page('Kinetic — motion graphics — QUBA', 'Intro'));
  write('QUBA/404.html', page('404 — QUBA'));
  write('my-ai-universe/index.html', page('MY AI UNIVERSE — Studio'));
  write('my-ai-universe/pl/index.html', page('MY AI UNIVERSE — Studio'));
  write('my-ai-universe/en/index.html', page('MY AI UNIVERSE — Studio'));
  write('my-ai-universe/de/index.html', page('MY AI UNIVERSE — Studio'));
  write('ReksioProms/plansze/_src2/source.html', page('Robocze źródło — nie publikować'));
  write('lista-stron/index.html', page('stary indeks — nie skanować samego siebie'));

  const out = execFileSync(process.execPath, [script, root], { encoding: 'utf8' });
  assert.match(out, /lista stron: \d+ stron w \d+ projektach/);

  const manifestPath = path.join(root, 'lista-stron', 'manifest.json');
  const htmlPath = path.join(root, 'lista-stron', 'index.html');
  assert.ok(fs.existsSync(htmlPath), 'lista-stron/index.html powstał');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const html = fs.readFileSync(htmlPath, 'utf8');

  const paths = manifest.items.map((it) => it.path);
  assert.ok(paths.includes('./'), 'strona główna /05/ jest na liście');
  assert.ok(paths.includes('warsaw-map/miejsce/lazienki/'), 'zagnieżdżona strona miejsca jest na liście');
  assert.ok(paths.includes('QUBA/pl/projekt/nova/'), 'podstrona Astro jest na liście');
  assert.ok(!paths.some((p) => /404\.html$/.test(p)), 'strony 404 są pomijane');
  assert.ok(!paths.some((p) => p.includes('lista-stron')), 'indeks nie skanuje sam siebie');
  assert.ok(!paths.some((p) => p.includes('_src')), 'katalogi robocze _src są pomijane');

  // Kolejność: projekty z ORDER przed nieznanymi, wewnątrz grupy index → pl → en → de.
  assert.equal(manifest.groups[0].key, '_root');
  const my = manifest.items.filter((it) => it.group === 'my-ai-universe');
  assert.deepEqual(my.map((it) => it.path), [
    'my-ai-universe/',
    'my-ai-universe/pl/',
    'my-ai-universe/en/',
    'my-ai-universe/de/',
  ], 'kolejność stron w projekcie');
  assert.deepEqual(
    my.map((it) => it.title),
    [
      'MY AI UNIVERSE — Studio',
      'MY AI UNIVERSE — Studio (PL)',
      'MY AI UNIVERSE — Studio (EN)',
      'MY AI UNIVERSE — Studio (DE)',
    ],
    'wersje językowe o tym samym tytule dostają język w nawiasie',
  );

  // Przekierowanie z QUBA/index.html: czytelny tytuł zamiast „Redirecting to…”.
  const quba = manifest.items.find((it) => it.path === 'QUBA/');
  assert.equal(quba.title, 'QUBA — start');
  assert.equal(quba.redirect, '/05/QUBA/pl/');
  assert.equal(quba.url, 'https://adrianmikigo-cloud.github.io/05/QUBA/');

  // Ta sama nazwa projektu w PL i EN (np. „Kinetic — motion graphics”) — język w tytule.
  const kinetic = manifest.items.filter((it) => it.path.includes('kinetic/'));
  assert.deepEqual(
    kinetic.map((it) => it.title).sort(),
    ['Kinetic — motion graphics — QUBA (EN)', 'Kinetic — motion graphics — QUBA (PL)'],
    'język w tytule także dla zagnieżdżonych ścieżek językowych',
  );

  // Opisy i tytuły z HTML (z rozkodowaniem encji).
  const admin = manifest.items.find((it) => it.path === 'warsaw-map/admin.html');
  assert.equal(admin.title, 'WARSAW MAP — panel administracyjny');
  const zoo = manifest.items.find((it) => it.path === 'warsaw-map/miejsce/zoo/');
  assert.equal(zoo.description, 'ZOO');

  // Linki w gotowym HTML są względne (../) — działają z /05/lista-stron/.
  assert.match(html, /href="\.\.\/warsaw-map\/miejsce\/lazienki\/"/);
  assert.match(html, /href="\.\.\/QUBA\/pl\/projekt\/nova\/"/);
  assert.match(html, /href="\.\.\/my-ai-universe\/pl\/"/);
  assert.doesNotMatch(html, /href="\/05\//, 'brak linków zakorzenionych w /05/');

  // Tyle samo kart w HTML, ile pozycji w manifeście; licznik zgodny.
  assert.equal((html.match(/class="page"/g) || []).length, manifest.items.length);
  assert.match(html, new RegExp(`<b id="cnt">${manifest.items.length}</b>`));
  assert.equal(manifest.count, manifest.items.length);
  assert.match(html, /<title>LISTA STRON/);

  // id sekcji są unikalne (nawigacja kotwicami).
  const ids = [...html.matchAll(/<section class="site"[^>]* id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'unikalne id sekcji');

  console.log(`LISTA STRON: ${manifest.items.length} stron, ${manifest.groups.length} projektów — linki, przekierowania, wersje językowe, 404 OK`);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
