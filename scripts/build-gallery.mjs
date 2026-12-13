#!/usr/bin/env node
/**
 * GALERIA — SPIS WSZYSTKICH GRAFIK
 *
 * Skanuje repozytorium, znajduje każdą grafikę (rastr + SVG) i buduje:
 *   galeria-grafik/index.html      — siatka z filtrami, licznikiem i lightboxem
 *   galeria-grafik/thumbs/<n>.webp — miniatury 480 px (siatka)
 *   galeria-grafik/previews/<n>.webp — podglądy 1600 px (lightbox)
 *   galeria-grafik/manifest.json   — pełna lista z metadanymi
 *
 * Oryginały pozostają tam, gdzie leżą — galeria linkuje do nich bezpośrednio,
 * więc każdy plik jest osiągalny w oryginalnej rozdzielczości.
 *
 * Użycie:  node scripts/build-gallery.mjs [--clean]
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';


const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'galeria-grafik');
// resvg pochodzi z generatora FrightWorld (jedyne miejsce w repo z tą zależnością)
const resvgRequire = createRequire(path.join(here, '..', 'FrightWorld', 'source', 'package.json'));
function renderSvg(svgPath, pngPath, width) {
  const { Resvg } = resvgRequire('@resvg/resvg-js');
  const svg = fs.readFileSync(svgPath, 'utf8');
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: '#0a0707' });
  fs.writeFileSync(pngPath, r.render().asPng());
}
const thumbsDir = path.join(outDir, 'thumbs');
const previewsDir = path.join(outDir, 'previews');

// Pomijamy tylko: zależności, build-y, robocze źródła `_src*` (203 MB) oraz
// wygenerowane duplikaty miniatur. Wszystko inne trafia do galerii.
const SKIP_DIRS = new Set(['node_modules', '.git', '.pages-out', 'dist', 'out', '__pycache__']);
const SKIP_PATHS = new Set([
  'FrightWorld/media/thumbs',  // duplikaty plansz 4K (1280 px)
  'FrightWorld/media/web',     // duplikaty plansz 4K (1800 px)
  'galeria-grafik/thumbs',
  'galeria-grafik/previews',
]);
const RASTER = /\.(jpe?g|png|webp|gif|avif)$/i;
const VECTOR = /\.svg$/i;

/** grupa = pierwszy katalog; etykieta i opis po polsku */
const GROUPS = {
  FrightWorld: { label: 'FRIGHT WORLD', desc: 'Brand sheet 4K: logo, 10 propozycji, 10 alternatyw, maskotka, UI.' },
  ReksioProms: { label: 'REKSIO PROMS', desc: 'Plansze postaci, tapety, panoramy, kampanie i grafiki promocyjne.' },
  'XDZAPER-galeria': { label: 'XDZAPER', desc: 'Galeria grafik gamingowych: plansze i podglądy.' },
  'onelove-orchestra': { label: 'ONE LOVE ORCHESTRA', desc: 'Materiały zespołu: promos i media.' },
  cinematic: { label: 'FIVE VOICES', desc: 'Ikony i grafiki opowieści kinowej.' },
  'slad-dzwieku': { label: 'ŚLAD DŹWIĘKU', desc: 'Laboratorium dźwięku.' },
  'animation-studio': { label: 'ANIMATION STUDIO', desc: 'Studio animacji.' },
  _root: { label: 'INNE', desc: 'Pliki poza projektami.' },
};

function walk(dir, acc) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      if (entry.name.startsWith('_src')) continue;
      if (SKIP_PATHS.has(path.relative(root, full).split(path.sep).join('/'))) continue;
      walk(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
}

const args = process.argv.slice(2);
if (args.includes('--clean')) {
  fs.rmSync(thumbsDir, { recursive: true, force: true });
  fs.rmSync(previewsDir, { recursive: true, force: true });
}
fs.mkdirSync(thumbsDir, { recursive: true });
fs.mkdirSync(previewsDir, { recursive: true });

const all = [];
walk(root, all);
const files = all
  .filter((p) => RASTER.test(p) || VECTOR.test(p))
  .filter((p) => !p.startsWith(outDir))
  .filter((p) => !/FRIGHT-WORLD-plansze-4K\.zip$/.test(p))
  .sort();

console.log(`Znaleziono ${files.length} grafik. Buduję miniatury…`);

const items = [];
let i = 0;
for (const abs of files) {
  const rel = path.relative(root, abs).split(path.sep).join('/');
  const parts = rel.split('/');
  const group = parts.length > 1 ? parts[0] : '_root';
  const isSvg = VECTOR.test(abs);
  const isGif = /\.gif$/i.test(abs);
  const stat = fs.statSync(abs);
  const id = String(i++).padStart(4, '0');
  const thumbRel = `thumbs/${id}.webp`;
  const prevRel = `previews/${id}.webp`;
  const thumbAbs = path.join(outDir, thumbRel);
  const prevAbs = path.join(outDir, prevRel);

  let w = 0, h = 0;
  try {
    if (isSvg) {
      // SVG -> PNG przez resvg (biblioteka generatora FrightWorld), potem miniaturka
      const pngTmp = path.join(outDir, `.tmp-${id}.png`);
      renderSvg(abs, pngTmp, 1400);
      execFileSync('convert', ['-background', '#0a0707', pngTmp, '-resize', '480x480>', '-quality', '78', thumbAbs], { stdio: 'pipe' });
      execFileSync('convert', ['-background', '#0a0707', pngTmp, '-resize', '1280x1280>', '-quality', '68', prevAbs], { stdio: 'pipe' });
      fs.rmSync(pngTmp, { force: true });
    } else {
      const size = execFileSync('identify', ['-format', '%w %h', abs], { encoding: 'utf8' }).trim().split(' ');
      w = +size[0]; h = +size[1];
      if (!isGif) {
        if (!fs.existsSync(thumbAbs)) execFileSync('convert', [abs, '-resize', '480x480>', '-quality', '76', '-strip', thumbAbs], { stdio: 'pipe' });
        if (!fs.existsSync(prevAbs)) execFileSync('convert', [abs, '-resize', '1280x1280>', '-quality', '66', '-strip', prevAbs], { stdio: 'pipe' });
      }
    }
  } catch (e) {
    // uszkodzony plik — zostaw wpis bez miniatury
  }

  const hasThumb = fs.existsSync(thumbAbs);
  const hasPrev = fs.existsSync(prevAbs);
  items.push({
    id,
    name: parts[parts.length - 1],
    path: rel,
    dir: parts.slice(0, -1).join('/'),
    group: GROUPS[group] ? group : '_root',
    label: (GROUPS[group] || GROUPS._root).label,
    svg: isSvg,
    kb: Math.round(stat.size / 1024),
    w, h,
    thumb: hasThumb ? thumbRel : null,
    preview: hasPrev ? prevRel : (hasThumb ? thumbRel : null),
    mtime: stat.mtime.toISOString().slice(0, 10),
  });
}

fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), count: items.length, items }, null, 1));

/* ---------- strona ---------- */

const groupCounts = {};
for (const it of items) groupCounts[it.group] = (groupCounts[it.group] || 0) + 1;
const groupKeys = Object.keys(GROUPS).filter((g) => groupCounts[g]);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Strona galerii leży w /galeria-grafik/, a pliki w katalogach projektów — stąd "../".
const up = (rel) => '../' + rel.split('/').map(encodeURIComponent).join('/');

const chips = [
  `<button class="chip on" data-g="all">Wszystko <b>${items.length}</b></button>`,
  ...groupKeys.map((g) => `<button class="chip" data-g="${esc(g)}">${esc(GROUPS[g].label)} <b>${groupCounts[g]}</b></button>`),
  `<button class="chip" data-g="__svg">Wektory <b>${items.filter((x) => x.svg).length}</b></button>`,
].join('\n      ');

const cards = items
  .filter((it) => it.thumb)
  .map((it) => {
    const r = it.w && it.h ? `${it.w}×${it.h}` : (it.svg ? 'SVG' : '');
    return `<figure class="card" data-g="${esc(it.group)}" ${it.svg ? 'data-svg="1"' : ''} data-id="${it.id}">
        <a class="shot" href="${esc(it.preview)}" data-full="${esc(it.path)}" data-name="${esc(it.name)}" title="${esc(it.path)}">
          <img loading="lazy" src="${esc(it.thumb)}" alt="${esc(it.name)}">
        </a>
        <figcaption>
          <b title="${esc(it.name)}">${esc(it.name)}</b>
          <span class="meta">${esc(it.dir)}${r ? ' · ' + r : ''} · ${it.kb} KB</span>
          <span class="acts">
            <a href="${esc(up(it.path))}" data-full="${esc(up(it.path))}" target="_blank" rel="noopener">oryginał</a>
            <a href="${esc(up(it.path))}" download>pobierz</a>
          </span>
        </figcaption>
      </figure>`;
  })
  .join('\n');

const html = `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GALERIA — wszystkie grafiki (${items.length})</title>
<meta name="description" content="Spis wszystkich grafik w repozytorium: ${items.length} plików z FRIGHT WORLD, REKSIO PROMS, XDZAPER, ONE LOVE ORCHESTRA i FIVE VOICES. Miniatury, podglądy i oryginały w pełnej rozdzielczości.">
<style>
  :root{
    --bg:#0a0707; --bg1:#0f0b0a; --panel:#141010; --line:#261b17; --ink:#f5e7c8;
    --mut:#9c8f83; --dim:#6b5c50; --acc:#ff5a1f; --bone:#c9974f;
  }
  *{box-sizing:border-box}
  html,body{margin:0;background:var(--bg);color:var(--ink);font-family:ui-sans-serif,system-ui,"Segoe UI",Roboto,Arial,sans-serif}
  body{background:
    radial-gradient(1100px 620px at 6% -8%, rgba(255,90,31,.12), transparent 60%),
    radial-gradient(900px 700px at 100% 106%, rgba(122,15,43,.2), transparent 62%), var(--bg);}
  a{color:inherit}
  .wrap{max-width:1680px;margin:0 auto;padding:40px 28px 80px}
  header{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-end;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:24px}
  .brand{display:flex;gap:16px;align-items:center}
  .bar{width:8px;height:74px;background:var(--acc);border-radius:2px}
  h1{margin:0;font-size:clamp(26px,4vw,46px);letter-spacing:.02em;text-transform:uppercase;font-weight:900;line-height:.98}
  h1 b{color:var(--acc)}
  .tag{margin:6px 0 0;color:var(--mut);font-size:14px;letter-spacing:.16em;text-transform:uppercase}
  .stats{text-align:right;color:var(--mut);font-size:13px;line-height:1.9;letter-spacing:.04em}
  .stats b{color:var(--ink)}
  .intro{color:var(--mut);max-width:80ch;line-height:1.7;font-size:15px;margin:26px 0 0}
  .intro b{color:var(--ink)}
  .filters{position:sticky;top:0;z-index:20;display:flex;flex-wrap:wrap;gap:10px;align-items:center;
    padding:16px 0;margin:22px 0 6px;background:linear-gradient(180deg,var(--bg) 70%,transparent);backdrop-filter:blur(6px)}
  .chip{appearance:none;cursor:pointer;border:1px solid var(--line);background:var(--panel);color:var(--mut);
    padding:9px 14px;border-radius:999px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;transition:.15s}
  .chip b{color:var(--ink);margin-left:6px}
  .chip:hover{border-color:#4a3a33;color:var(--ink)}
  .chip.on{background:var(--acc);border-color:var(--acc);color:#12100d}
  .chip.on b{color:#12100d}
  .search{flex:1 1 220px;min-width:180px;background:var(--panel);border:1px solid var(--line);color:var(--ink);
    border-radius:999px;padding:10px 16px;font-size:13px;outline:none}
  .search:focus{border-color:var(--acc)}
  .count{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim);white-space:nowrap}
  .count b{color:var(--acc)}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px;margin-top:18px}
  .card{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;
    transition:transform .16s ease, border-color .16s ease}
  .card:hover{transform:translateY(-3px);border-color:#4a3a33}
  .shot{display:block;aspect-ratio:16/10;background:#080605;overflow:hidden;position:relative}
  .shot img{width:100%;height:100%;object-fit:cover;display:block}
  .shot::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 60px rgba(0,0,0,.55);pointer-events:none}
  figcaption{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
  figcaption b{font-size:13px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .meta{font-size:11px;color:var(--dim);letter-spacing:.03em;line-height:1.4;word-break:break-word}
  .acts{display:flex;gap:14px;margin-top:auto;padding-top:8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
  .acts a{color:var(--acc);text-decoration:none;border-bottom:1px solid rgba(255,90,31,.35)}
  .acts a:hover{color:#ffb08a}
  .empty{padding:60px 0;text-align:center;color:var(--dim)}
  .lb{position:fixed;inset:0;display:none;place-items:center;background:rgba(5,3,3,.95);z-index:60;padding:24px}
  .lb.on{display:grid}
  .lb img{max-width:100%;max-height:82vh;border:1px solid #2a1f1c;box-shadow:0 40px 120px -40px #000;background:#0a0707}
  .lb .bar2{position:absolute;left:0;right:0;bottom:0;padding:14px 22px;display:flex;gap:18px;justify-content:space-between;
    align-items:center;background:linear-gradient(0deg,rgba(0,0,0,.9),transparent);font-size:12px;color:var(--mut)}
  .lb .bar2 b{color:var(--ink)}
  .lb button{appearance:none;cursor:pointer;background:rgba(20,16,16,.9);border:1px solid #3a2f2a;color:var(--ink);
    width:44px;height:44px;border-radius:50%;font-size:20px;line-height:1}
  .lb .x{position:absolute;top:18px;right:18px}
  .lb .prev{position:absolute;left:18px;top:50%;transform:translateY(-50%)}
  .lb .next{position:absolute;right:18px;top:50%;transform:translateY(-50%)}
  footer{margin-top:60px;padding-top:22px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:16px;
    justify-content:space-between;color:var(--dim);font-size:12px;letter-spacing:.06em}
  @media(max-width:640px){.grid{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}.stats{text-align:left}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand">
      <span class="bar"></span>
      <div>
        <h1>GALERIA <b>GRAFIK</b></h1>
        <p class="tag">wszystko, co jest w repozytorium</p>
      </div>
    </div>
    <div class="stats">
      <b>${items.length}</b> grafik w <b>${groupKeys.length}</b> projektach<br>
      miniatury 480 px · podglądy 1600 px · oryginały bez zmian<br>
      wygenerowano ${new Date().toISOString().slice(0, 10)}
    </div>
  </header>

  <p class="intro">
    Jeden indeks wszystkich grafik: plansze 4K, tapety, panoramy, kampanie, maskotki, ikony, wektory SVG i pliki do pobrania.
    Filtruj po projekcie albo wpisz fragment nazwy. Klik otwiera podgląd, a <b>oryginał</b> i <b>pobierz</b> prowadzą do pliku
    w pełnej rozdzielczości — nic nie jest konwertowane na stronie.
  </p>

  <div class="filters" id="filters">
      ${chips}
      <input class="search" id="q" type="search" placeholder="Szukaj: twarzy, tapety, drip, 4K…" aria-label="Szukaj grafik">
      <span class="count"><b id="cnt">${items.length}</b> z ${items.length}</span>
  </div>

  <div class="grid" id="grid">
${cards}
  </div>
  <div class="empty" id="empty" hidden>Brak grafik dla tego filtra.</div>

  <footer>
    <span>© 2026 · ${items.length} plików · źródła w repozytorium</span>
    <span>FRIGHT WORLD · REKSIO PROMS · XDZAPER · ONE LOVE ORCHESTRA · FIVE VOICES</span>
  </footer>
</div>

<div class="lb" id="lb" role="dialog" aria-modal="true">
  <button class="x" id="lbx" aria-label="Zamknij">✕</button>
  <button class="prev" id="lbp" aria-label="Poprzednia">‹</button>
  <button class="next" id="lbn" aria-label="Następna">›</button>
  <img id="lbi" alt="">
  <div class="bar2">
    <span id="lbn2"></span>
    <span id="lbd"></span>
    <a id="lbo" href="#" target="_blank" rel="noopener" style="color:var(--acc);text-decoration:none">oryginał ↗</a>
  </div>
</div>

<script>
const cards = [...document.querySelectorAll('.card')];
const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
let group = 'all', q = '';

function apply(){
  const needle = q.trim().toLowerCase();
  let shown = 0;
  for (const c of cards){
    const g = c.dataset.g, isSvg = c.dataset.svg === '1';
    const text = c.textContent.toLowerCase();
    const okG = group === 'all' || (group === '__svg' ? isSvg : g === group);
    const okQ = !needle || text.includes(needle);
    const on = okG && okQ;
    c.style.display = on ? '' : 'none';
    if (on) shown++;
  }
  empty.hidden = shown > 0;
  document.getElementById('cnt').textContent = shown;
}
document.getElementById('filters').addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b));
  group = b.dataset.g; apply();
});
document.getElementById('q').addEventListener('input', (e) => { q = e.target.value; apply(); });

// lightbox
const lb = document.getElementById('lb'), lbi = document.getElementById('lbi'),
      lbn2 = document.getElementById('lbn2'), lbd = document.getElementById('lbd'), lbo = document.getElementById('lbo');
let cur = -1;
const visible = () => cards.filter((c) => c.style.display !== 'none');
function show(card){
  const all = visible(); cur = all.indexOf(card);
  const a = card.querySelector('.shot');
  lbi.src = a.getAttribute('href');
  lbn2.textContent = a.dataset.name;
  lbd.textContent = card.querySelector('.meta').textContent;
  lbo.href = a.dataset.full;
  lb.classList.add('on');
}
function step(d){ const all = visible(); if (!all.length) return; cur = (cur + d + all.length) % all.length; show(all[cur]); }
grid.addEventListener('click', (e) => {
  const a = e.target.closest('.shot'); if (!a) return;
  e.preventDefault(); show(a.closest('.card'));
});
document.getElementById('lbx').onclick = () => lb.classList.remove('on');
document.getElementById('lbp').onclick = () => step(-1);
document.getElementById('lbn').onclick = () => step(1);
lb.addEventListener('click', (e) => { if (e.target === lb) lb.classList.remove('on'); });
addEventListener('keydown', (e) => {
  if (!lb.classList.contains('on')) return;
  if (e.key === 'Escape') lb.classList.remove('on');
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
apply();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(outDir, 'index.html'), html);

/* prosty indeks JSON do dalszych narzędzi */
console.log(`✔ galeria-grafik/index.html — ${items.length} wpisów, ${items.filter((x) => x.thumb).length} miniatur`);
const missing = items.filter((x) => !x.thumb);
if (missing.length) console.log(`  bez miniatury: ${missing.length} (${missing.slice(0, 5).map((m) => m.name).join(', ')}…)`);
