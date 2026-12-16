#!/usr/bin/env node
/**
 * LISTA STRON — indeks wszystkich stron opublikowanych pod /05/.
 *
 * Skanuje gotowy artefakt GitHub Pages (katalog ze wszystkimi stronami:
 * legacy WARSAW FIVE, statyczne galerie, zbudowane Astro/Vite), wyciąga
 * <title>, meta description i przekierowania, a następnie zapisuje:
 *
 *   <artefakt>/lista-stron/index.html    — lista stron z filtrami i szukaniem
 *   <artefakt>/lista-stron/manifest.json — ta sama lista w formie danych
 *
 * Dzięki temu lista nie rozjeżdża się z tym, co naprawdę trafiło na Pages:
 * źródłem jest artefakt, nie ręczna lista w kodzie. Skrypt uruchamia się
 * w CI po złożeniu artefaktu (pages.yml), a lokalnie można go wskazać na
 * dowolny katalog ze stronami.
 *
 * Użycie:
 *   node scripts/build-page-list.mjs .pages-out
 *   node scripts/build-page-list.mjs .pages-out --out lista-stron
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://adrianmikigo-cloud.github.io/05/';
const OUT_DEFAULT = 'lista-stron';
const SKIP_DIRS = new Set(['node_modules', '.git', '__pycache__', '.pages-out', '_src']);

/** Opis projektów — kolejność w ORDER wyznacza kolejność sekcji na stronie. */
const GROUPS = {
  _root: {
    label: 'WARSAW FIVE — strony główne',
    tag: 'Start',
    desc: 'Strona startowa /05/ oraz pojedyncze strony projektu: katalog, wideo, tapety, plansze, głosy, podgląd gałęzi.',
  },
  'my-ai-universe': {
    label: 'MY AI UNIVERSE',
    tag: 'Studio',
    desc: 'AI Character & Cinematic Creation Studio — aplikacja studia (PL / EN / DE).',
  },
  QUBA: {
    label: 'QUBA',
    tag: 'Portfolio',
    desc: 'Bilingual creative portfolio (PL / EN) z podstronami projektów i kontaktem.',
  },
  'QUBA-2': {
    label: 'QUBA-2 — Motion Edition',
    tag: 'Portfolio',
    desc: 'Kinetic darkroom: neon-lime, cząsteczki, kursor i choreografia odsłon.',
  },
  'QUBA-3': {
    label: 'QUBA-3 — Graphic Portfolio',
    tag: 'Portfolio',
    desc: 'Edycyjne portfolio graficzne: kobalt, ciepły papier, półtony.',
  },
  'QUBA-4': {
    label: 'QUBA-4 — Quiet Gallery',
    tag: 'Portfolio',
    desc: 'Spokojna, galeryjna odsłona portfolio QUBA.',
  },
  'QUBA-5': {
    label: 'QUBA-5 — Gallery in Motion',
    tag: 'Portfolio',
    desc: 'Poziomy pas projektów, strzałki i ręczny slider.',
  },
  'QUBA-6': {
    label: 'QUBA-6 — Design Lab',
    tag: 'Portfolio',
    desc: 'Konfigurator na żywo: 8 układów, 8 stylów, 8 palet.',
  },
  'QUBA-7': {
    label: 'QUBA-7 — Design Lab / right rail',
    tag: 'Portfolio',
    desc: 'Design Lab w szufladzie po prawej krawędzi.',
  },
  'QUBA-8': {
    label: 'QUBA-8 — Layout Lab',
    tag: 'Portfolio',
    desc: 'Osiem wyraźnie różnych układów galerii z miniaturą podglądu.',
  },
  'QUBA-9': {
    label: 'QUBA-9 — Contrast Atlas',
    tag: 'Portfolio',
    desc: 'Wysokokontrastowa edycja z naprzemiennymi ciemnymi rozdziałami.',
  },
  Q34: {
    label: 'Q34 — Graphic Design Studio',
    tag: 'Portfolio',
    desc: 'Niezależne studio graficzne: ciepły papier, głęboka czerń, ember.',
  },
  'TRS-BERLIN': {
    label: 'TRS BERLIN',
    tag: 'Strona firmowa',
    desc: 'Transport i logistyka — strona bazowa.',
  },
  'TRS-BERLIN-MOTION': {
    label: 'TRS BERLIN — Motion Edition',
    tag: 'Strona firmowa',
    desc: 'Odsłona z animowaną trasą, licznikami, tickerem i parallaxem.',
  },
  'REKSIO-FIGHT-IMMERSIVE': {
    label: 'REKSIO FIGHT TEAM — Immersive',
    tag: 'Strona firmowa',
    desc: 'Kinowa odsłona strony klubu: scroll choreography i WebGL.',
  },
  'onelove-orchestra': {
    label: 'ONE LOVE ORCHESTRA',
    tag: 'Muzyka',
    desc: 'Strona zespołu reggae, multimedialna galeria FLOW i grafiki promocyjne.',
  },
  'slad-dzwieku': {
    label: 'ŚLAD DŹWIĘKU',
    tag: 'Muzyka',
    desc: 'Generator muzyki i wizualizacji w przeglądarce (Web Audio + Canvas).',
  },
  cinematic: {
    label: 'FIVE VOICES — Ulica Pięciu Głosów',
    tag: 'Gra',
    desc: 'Interaktywna gra filmowa: misje, wybory, dowody, dedukcje, finały; studio scen i obsada.',
  },
  'galeria-grafik': {
    label: 'GALERIA GRAFIK',
    tag: 'Grafiki',
    desc: 'Jeden indeks wszystkich grafik z repozytorium — miniatury, podglądy, oryginały.',
  },
  ReksioProms: {
    label: 'REKSIO PROMS',
    tag: 'Grafiki',
    desc: 'Grafiki promocyjne, plansze referencyjne, tapety, panoramy, kolekcje i kampanie 4K.',
  },
  'MMA-POSTER-PROJECT': {
    label: 'MMA POSTER PROJECT',
    tag: 'Grafiki',
    desc: 'Plakaty MMA z Reksiem, logotypami partnerów i efektami.',
  },
  FrightWorld: {
    label: 'FRIGHT WORLD',
    tag: 'Grafiki',
    desc: 'Brand book 4K: logo, propozycje, alternatywy, maskotka, headery, UI.',
  },
  LECHIA_WALLPAPERS: {
    label: 'LECHIA GDAŃSK — ULTRAS EDITION',
    tag: 'Tapety',
    desc: '10 tapet Full HD i 4K z oryginalnych fotografii kibicowskich.',
  },
  XDZAPER: {
    label: 'XDZAPER',
    tag: 'Gry',
    desc: 'Galeria grafik gamingowych, czat i strefa mini-gier.',
  },
  'animation-studio': {
    label: 'ANIMATION STUDIO',
    tag: 'Studio',
    desc: 'Offline’owe studio produkcji animacji (IndexedDB, bez serwera).',
  },
  'universal-website-modifier': {
    label: 'UNIVERSAL WEBSITE MODIFIER',
    tag: 'Narzędzie',
    desc: 'Konfigurator i generator promptów do modyfikacji istniejących stron.',
  },
  'warsaw-map': {
    label: 'WARSAW MAP',
    tag: 'Atlas',
    desc: 'Interaktywny atlas Warszawy: mapa, trasy, galeria, panel produkcji, świat gry.',
  },
  'warsaw-map/miejsce': {
    label: 'WARSAW MAP — Miejsca',
    tag: 'Atlas',
    desc: 'Karty wszystkich miejsc z atlasu Warszawy: opisy, fakty, galerie i powiązane trasy.',
  },
  'city-reborn': {
    label: 'CITY REBORN',
    tag: 'Archiwum',
    desc: 'AI rekonstrukcja miast zniszczonych wojną.',
  },
  studio: {
    label: 'STUDIO',
    tag: 'Media',
    desc: 'Przeglądarka katalogu multimediów WARSAW FIVE.',
  },
  book: {
    label: 'BOOK — Warszawa Mapa',
    tag: 'Księga',
    desc: 'Interaktywna księga ilustrowana, Tom I.',
  },
  book02: {
    label: 'BOOK 02 — Tom II / gra',
    tag: 'Księga + gra',
    desc: 'Dodatkowe wydanie księgi i gra „Ulica, której nie ma”.',
  },
  library: {
    label: 'LIBRARY',
    tag: 'Biblioteka',
    desc: 'Jedno wejście do kadrów, scen i filmów projektu.',
  },
  keyframes: {
    label: 'KEYFRAMES',
    tag: 'Kadry',
    desc: 'Kinowy pokaz kadrów kluczowych WARSAW FIVE.',
  },
  flow: {
    label: 'FLOW',
    tag: 'Film',
    desc: 'Trailer room — przegląd klipów i przejść.',
  },
  ANIMATION_TEST: {
    label: 'ANIMATION TEST',
    tag: 'Animacja',
    desc: 'Testy animacji 2D, storyboardy i pokazy zoomów.',
  },
  'anim/demo': {
    label: 'ANIM DEMO',
    tag: 'Demo',
    desc: 'Live demo serialu animowanego 2D.',
  },
  demo: {
    label: 'DEMO',
    tag: 'Demo',
    desc: 'Demo multimedialne WARSAW FIVE: filmy, lektor, efekty, ambienty.',
  },
  'flow-test': {
    label: 'FLOW TEST',
    tag: 'Test',
    desc: 'Test Google Flow / Veo — para kadrów 24 → 25.',
  },
  heroes: {
    label: 'HEROES',
    tag: 'Galeria',
    desc: 'Pięcioro bohaterów projektu w portretach i stylach.',
  },
  'story-studio': {
    label: 'STORY STUDIO',
    tag: 'Studio',
    desc: 'Warsztat produkcji historii i filmu.',
  },
  wallpapers_arcane_oil: {
    label: 'WALLPAPERS ARCANE OIL',
    tag: 'Galeria',
    desc: 'Cinematic character wallpapers 16:9 w stylu olejnym.',
  },
  ATLAS: {
    label: 'AUDI ATLAS — atlas 3D Audi R8',
    tag: '3D',
    desc: 'Interaktywny atlas 3D Audi R8: 94 części, rozkładanka, lakier, X-ray, siatka, etykiety, matcap, pokaz automatyczny.',
  },
  SMAX: {
    label: 'SMAX — instrukcja Ford Galaxy / S-MAX',
    tag: 'Narzędzie',
    desc: 'Przeszukiwarka instrukcji obsługi (PDF 304 strony) z analizą problemów na podstawie treści manuala.',
  },
  AUTO: {
    label: 'AUTO — awarie samochodowe i jak działa auto',
    tag: 'Narzędzie',
    desc: 'Kody OBD-II (9 533), objaw → kroki diagnozy (99), opis układów auta i katalog otwartych projektów.',
  },
};

const ORDER = [
  '_root',
  'my-ai-universe',
  'QUBA',
  'QUBA-2',
  'QUBA-3',
  'QUBA-4',
  'QUBA-5',
  'QUBA-6',
  'QUBA-7',
  'QUBA-8',
  'QUBA-9',
  'Q34',
  'TRS-BERLIN',
  'TRS-BERLIN-MOTION',
  'REKSIO-FIGHT-IMMERSIVE',
  'onelove-orchestra',
  'slad-dzwieku',
  'cinematic',
  'galeria-grafik',
  'ReksioProms',
  'MMA-POSTER-PROJECT',
  'FrightWorld',
  'LECHIA_WALLPAPERS',
  'XDZAPER',
  'animation-studio',
  'universal-website-modifier',
  'warsaw-map',
  'warsaw-map/miejsce',
  'SMAX',
  'AUTO',
  'ATLAS',
  'city-reborn',
  'studio',
  'book',
  'book02',
  'library',
  'keyframes',
  'flow',
  'ANIMATION_TEST',
  'anim/demo',
  'demo',
  'flow-test',
  'heroes',
  'story-studio',
  'wallpapers_arcane_oil',
];

/** Strona główna artefaktu jest opisana własną treścią w kafelkach. */
const PAGE_OVERRIDES = {
  'index.html': { description: 'Strona startowa /05/: projekty WARSAW FIVE i kafelki galerii.' },
};

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–',
  hellip: '…', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  bdquo: '„', copy: '©', reg: '®', trade: '™', middot: '·', bull: '•', times: '×',
  deg: '°', plusmn: '±', frac12: '½', frac14: '¼', frac34: '¾', euro: '€', pound: '£',
  yen: '¥', cent: '¢', sect: '§', para: '¶', rarr: '→', larr: '←', uarr: '↑', darr: '↓',
  aacute: 'á', Aacute: 'Á', eacute: 'é', Eacute: 'É', oacute: 'ó', Oacute: 'Ó',
  ntilde: 'ñ', Ntilde: 'Ñ', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü', auml: 'ä',
  Auml: 'Ä', szlig: 'ß', ccedil: 'ç', Ccedil: 'Ç', iexcl: '¡', iquest: '¿',
};

function parseArgs(argv) {
  let root = '';
  let out = OUT_DEFAULT;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') out = argv[++i] || OUT_DEFAULT;
    else if (arg.startsWith('--out=')) out = arg.slice('--out='.length) || OUT_DEFAULT;
    else if (!arg.startsWith('-') && !root) root = arg;
  }
  return { root, out };
}

function decodeEntities(text) {
  return String(text).replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const hex = entity[1] === 'x' || entity[1] === 'X';
      const code = hex ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[entity] ?? NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function cleanText(raw) {
  return decodeEntities(String(raw).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function parseAttrs(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match;
  while ((match = re.exec(tag))) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attrs;
}

function readMeta(html, rel) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  let title = titleMatch ? cleanText(titleMatch[1]) : '';

  let description = '';
  let redirect = '';
  const metaRe = /<meta\b[^>]*>/gi;
  let tag;
  while ((tag = metaRe.exec(html))) {
    const attrs = parseAttrs(tag[0]);
    if (attrs.name?.toLowerCase() === 'description' && !description) {
      description = cleanText(attrs.content || '');
    }
    if (attrs['http-equiv']?.toLowerCase() === 'refresh' && !redirect) {
      const target = (attrs.content || '').match(/url\s*=\s*(.+)$/i);
      if (target) redirect = target[1].trim().replace(/^['"]|['"]$/g, '');
    }
  }

  if (!title) {
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1) title = cleanText(h1[1]);
  }

  const override = PAGE_OVERRIDES[rel];
  if (override) {
    title = override.title ?? title;
    description = override.description ?? description;
  }

  return { title, description, redirect };
}

function walkHtml(dir, outDirAbs, acc) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('_src')) continue;
      if (path.resolve(full) === path.resolve(outDirAbs)) continue;
      walkHtml(full, outDirAbs, acc);
    } else if (entry.isFile() && /\.html?$/i.test(entry.name)) {
      acc.push(full);
    }
  }
}

function urlPath(rel) {
  // ścieżka po /05/ (index.html → '', katalog/index.html → katalog/)
  if (rel === 'index.html') return '';
  if (rel.endsWith('/index.html')) return rel.slice(0, -'index.html'.length);
  return rel;
}

function encodePath(relPath) {
  return relPath
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
}

function hrefFromList(rel) {
  const p = urlPath(rel);
  return '../' + (p.endsWith('/') || p === '' ? encodePath(p) + (p ? '/' : '') : encodePath(p));
}

function fullUrl(rel) {
  const p = urlPath(rel);
  if (!p) return BASE_URL;
  return BASE_URL + encodePath(p.replace(/\/$/, '')) + (p.endsWith('/') ? '/' : '');
}

function groupKeyFor(rel) {
  const parts = rel.split('/');
  if (parts.length === 1) return '_root';
  const two = parts.slice(0, 2).join('/');
  if (GROUPS[two]) return two;
  return parts[0];
}

function groupMeta(key) {
  return GROUPS[key] ?? { label: key, tag: 'Projekt', desc: '' };
}

function pageSortKey(rel, key) {
  const inGroup = key === '_root' ? rel : rel.slice(key.length + 1);
  if (inGroup === 'index.html') return '0';
  if (inGroup.startsWith('pl/')) return '1' + inGroup;
  if (inGroup.startsWith('en/')) return '2' + inGroup;
  if (inGroup.startsWith('de/')) return '3' + inGroup;
  return '4' + inGroup;
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function slugId(key) {
  return 's-' + key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function buildPageHtml({ items, groupKeys, counts, generated, outName }) {
  const total = items.length;
  const sites = groupKeys.length;
  const byGroup = new Map(groupKeys.map((key) => [key, []]));
  for (const item of items) byGroup.get(item.group).push(item);

  const options = groupKeys
    .map((key) => {
      const meta = groupMeta(key);
      return `<option value="${esc(key)}">${esc(meta.label)} (${counts.get(key)})</option>`;
    })
    .join('\n      ');

  const sections = groupKeys
    .map((key) => {
      const meta = groupMeta(key);
      const list = byGroup.get(key);
      const rootHref = key === '_root' ? '../' : `../${encodePath(key)}/`;
      const rows = list
        .map((item) => {
          const shownPath = '/05/' + item.displayPath;
          const redirectNote = item.redirect
            ? `<span class="d">Przekierowanie → ${esc(item.redirect)}</span>`
            : item.description
              ? `<span class="d">${esc(item.description)}</span>`
              : '';
          return `        <li class="page"><a href="${esc(item.href)}" title="${esc(shownPath)}"><span class="t">${esc(item.title)}</span><span class="p">${esc(shownPath)}</span>${redirectNote}</a></li>`;
        })
        .join('\n');
      const openLink = key === '_root' ? '' : `\n          <a class="open-site" href="${esc(rootHref)}">otwórz projekt ↗</a>`;
      return `    <section class="site" data-g="${esc(key)}" id="${esc(slugId(key))}">
      <header class="site-head">
        <div class="site-title">
          <span class="tag">${esc(meta.tag)}</span>
          <h2>${esc(meta.label)}</h2>
          ${meta.desc ? `<p class="desc">${esc(meta.desc)}</p>` : ''}
        </div>
        <div class="site-side"><span class="n"><b class="shown">${list.length}</b> / ${list.length} stron</span>${openLink}</div>
      </header>
      <ul class="pages">
${rows}
      </ul>
    </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0b0c10">
<title>LISTA STRON — wszystkie strony na GitHub Pages (/05/)</title>
<meta name="description" content="Indeks wszystkich stron opublikowanych w repozytorium 05 na GitHub Pages: ${total} stron w ${sites} projektach — WARSAW FIVE, MY AI UNIVERSE, QUBA, Q34, TRS Berlin, One Love Orchestra, galerie i nie tylko.">
<style>
  :root{color-scheme:dark;--bg:#0b0c10;--panel:#13151b;--panel2:#171a21;--line:#292d37;--ink:#f2eee7;--muted:#a6aab4;--gold:#e6b86b;--blue:#8bc7d7}
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  body{margin:0;background:radial-gradient(ellipse at 72% -18%,#28313a 0,transparent 52%),var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
  a{color:inherit}
  code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em;color:var(--blue)}
  .wrap{width:min(1280px,calc(100% - 32px));margin:auto;padding:56px 0 64px}
  header.hero{max-width:860px}
  .eyebrow{color:var(--gold);font-size:.74rem;letter-spacing:.2em;text-transform:uppercase;margin:0}
  h1{font-size:clamp(2.5rem,6.5vw,4.6rem);line-height:.96;letter-spacing:-.05em;margin:.28em 0 .2em;font-weight:800}
  h1 b{color:var(--gold);font-weight:800}
  .lead{color:var(--muted);max-width:72ch;margin:0 0 18px}
  .lead code{color:var(--gold)}
  .stats{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;color:var(--muted);font-size:.84rem;margin:0 0 26px}
  .stats b{color:var(--ink);font-size:1.05rem}
  .stats a{color:var(--gold);text-decoration:none;border-bottom:1px solid rgba(230,184,107,.35)}
  .stats a:hover{color:#fff}
  .filters{position:sticky;top:0;z-index:30;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:14px 0;margin:0 0 6px;background:linear-gradient(180deg,var(--bg) 74%,rgba(11,12,16,.86));backdrop-filter:blur(8px);border-bottom:1px solid transparent}
  .filters.stuck{border-bottom-color:var(--line)}
  .search{flex:1 1 280px;min-width:200px;background:var(--panel);border:1px solid var(--line);color:var(--ink);border-radius:999px;padding:11px 18px;font-size:.9rem;outline:none}
  .search:focus{border-color:var(--gold)}
  .search::placeholder{color:#6f737d}
  select{background:var(--panel);border:1px solid var(--line);color:var(--ink);border-radius:999px;padding:10px 16px;font-size:.84rem;max-width:280px;outline:none;cursor:pointer}
  select:focus{border-color:var(--gold)}
  .count{font-size:.74rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
  .count b{color:var(--gold)}
  .site{padding:26px 0 4px;border-top:1px solid var(--line);margin-top:26px}
  .site:first-child{border-top:0;margin-top:4px;padding-top:10px}
  .site-head{display:flex;gap:14px 22px;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;margin-bottom:4px}
  .site-title{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-width:0}
  .tag{color:var(--blue);font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;border:1px solid rgba(139,199,215,.35);border-radius:999px;padding:3px 10px;white-space:nowrap}
  h2{font-size:clamp(1.1rem,2vw,1.4rem);letter-spacing:-.015em;margin:0;line-height:1.15}
  .site-title .desc{margin:2px 0 0;color:var(--muted);font-size:.84rem;flex-basis:100%;line-height:1.5}
  .site-side{display:flex;gap:14px;align-items:center;font-size:.76rem;color:var(--muted);white-space:nowrap}
  .site-side .n b{color:var(--ink)}
  .open-site{color:var(--gold);text-decoration:none;border-bottom:1px solid rgba(230,184,107,.35)}
  .open-site:hover{color:#fff}
  .pages{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}
  .page a{display:flex;flex-direction:column;gap:4px;height:100%;padding:12px 15px;border:1px solid var(--line);border-radius:13px;background:linear-gradient(145deg,var(--panel2),var(--panel));text-decoration:none;transition:transform .15s ease,border-color .15s ease}
  .page a:hover{transform:translateY(-2px);border-color:var(--gold)}
  .page .t{font-weight:650;font-size:.94rem;line-height:1.3;color:var(--ink);overflow-wrap:anywhere}
  .page .p{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.71rem;color:var(--blue);word-break:break-all}
  .page .d{font-size:.79rem;color:var(--muted);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .page[hidden],.site[hidden]{display:none}
  .empty{padding:56px 0;text-align:center;color:var(--muted)}
  footer{margin-top:48px;padding-top:20px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:10px 24px;justify-content:space-between;color:var(--muted);font-size:.78rem}
  footer a{color:var(--gold);text-decoration:none;border-bottom:1px solid rgba(230,184,107,.35)}
  a:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
  @media(max-width:640px){.wrap{padding-top:36px}.site-side{white-space:normal}.pages{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <p class="eyebrow">GitHub Pages · /05/ · pełny indeks</p>
    <h1>LISTA <b>STRON</b></h1>
    <p class="lead">Wszystkie strony opublikowane pod adresem <code>/05/</code> — projekty, portfolio, galerie, gry i pojedyncze podstrony. Szukaj po tytule, adresie i opisie albo zawęź listę do jednego projektu. Indeks jest generowany z artefaktu publikacji, więc pokazuje dokładnie to, co działa na Pages.</p>
    <div class="stats">
      <span><b>${total}</b> stron</span>
      <span><b>${sites}</b> projektów</span>
      <span>wygenerowano ${esc(generated)}</span>
      <a href="../">← strona główna /05/</a>
      <a href="../galeria-grafik/">galeria grafik</a>
    </div>
  </header>

  <div class="filters" id="filters">
    <input class="search" id="q" type="search" placeholder="Szukaj: Łazienki, QUBA, tapety, kontakt, gra…" aria-label="Szukaj stron" autocomplete="off">
    <select id="site" aria-label="Filtruj po projekcie">
      <option value="all">Wszystkie projekty (${total})</option>
      ${options}
    </select>
    <span class="count"><b id="cnt">${total}</b> z ${total}</span>
  </div>

  <main id="sites">
${sections}
  </main>
  <div class="empty" id="empty" hidden>Brak stron dla tego filtra. Wyczyść wyszukiwanie albo wybierz inny projekt.</div>

  <footer>
    <span>© 2026 · indeks wygenerowany automatycznie z artefaktu GitHub Pages · <code>/05/${esc(outName)}/</code></span>
    <span><a href="../">strona główna /05/</a> · <a href="manifest.json">manifest.json</a></span>
  </footer>
</div>

<script>
(() => {
  const rows = [...document.querySelectorAll('.page')];
  const sites = [...document.querySelectorAll('.site')];
  const input = document.getElementById('q');
  const select = document.getElementById('site');
  const counter = document.getElementById('cnt');
  const empty = document.getElementById('empty');
  const filters = document.getElementById('filters');
  const apply = () => {
    const needle = input.value.trim().toLowerCase();
    const chosen = select.value;
    let shown = 0;
    for (const site of sites) {
      const key = site.dataset.g;
      let visible = 0;
      for (const row of site.querySelectorAll('.page')) {
        const matchSite = chosen === 'all' || chosen === key;
        const matchText = !needle || row.textContent.toLowerCase().includes(needle) || (row.querySelector('a')?.getAttribute('href') || '').toLowerCase().includes(needle);
        const on = matchSite && matchText;
        row.hidden = !on;
        if (on) visible++;
      }
      site.hidden = visible === 0;
      const counterEl = site.querySelector('.shown');
      if (counterEl) counterEl.textContent = visible;
      shown += visible;
    }
    counter.textContent = shown;
    empty.hidden = shown > 0;
  };
  input.addEventListener('input', apply);
  select.addEventListener('change', apply);
  window.addEventListener('scroll', () => filters.classList.toggle('stuck', filters.getBoundingClientRect().top <= 0), { passive: true });
  const initial = new URLSearchParams(location.search);
  if (initial.get('q')) input.value = initial.get('q');
  const preferred = initial.get('projekt');
  if (preferred && [...select.options].some((option) => option.value === preferred)) select.value = preferred;
  apply();
})();
</script>
</body>
</html>
`;
}

function main() {
  const { root: rootArg, out } = parseArgs(process.argv.slice(2));
  if (!rootArg) {
    console.error('usage: node scripts/build-page-list.mjs <artifact-dir> [--out lista-stron]');
    return 2;
  }
  const root = path.resolve(rootArg);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error(`Nie znaleziono katalogu artefaktu: ${root}`);
    return 2;
  }
  const outDirAbs = path.join(root, out);
  const generated = new Date().toISOString().slice(0, 10);

  const files = [];
  walkHtml(root, outDirAbs, files);

  const items = [];
  for (const abs of files) {
    const rel = path.relative(root, abs).split(path.sep).join('/');
    if (/(^|\/)404\.html?$/i.test(rel)) continue; // strony błędu nie są celem ruchu
    const html = fs.readFileSync(abs, 'utf8');
    const meta = readMeta(html, rel);
    const group = groupKeyFor(rel);
    const groupInfo = groupMeta(group);
    let title = meta.title || meta.redirect || rel;
    let description = meta.description;
    if (meta.redirect) {
      if (/^redirect/i.test(title) || !meta.title) title = `${groupInfo.label} — start`;
      if (!description) description = '';
    }
    items.push({
      group,
      groupLabel: groupInfo.label,
      rel,
      title,
      description,
      redirect: meta.redirect || undefined,
      href: hrefFromList(rel),
      url: fullUrl(rel),
      displayPath: urlPath(rel),
    });
  }

  // Wersje językowe tej samej strony (np. /pl/, /en/, /de/ w MY AI UNIVERSE
  // albo /pl/projekt/ i /en/projekt/ w QUBA) mają identyczny <title> —
  // dopisujemy język, żeby dało się je rozróżnić na liście.
  const titleCounts = new Map();
  for (const item of items) {
    const key = `${item.group}|${item.title}`;
    titleCounts.set(key, (titleCounts.get(key) || 0) + 1);
  }
  for (const item of items) {
    if (titleCounts.get(`${item.group}|${item.title}`) > 1) {
      const lang = item.rel.match(/(?:^|\/)(pl|en|de)(?:\/|$)/i);
      if (lang) item.title = `${item.title} (${lang[1].toUpperCase()})`;
    }
  }

  const groupsPresent = new Map();
  for (const item of items) {
    if (!groupsPresent.has(item.group)) groupsPresent.set(item.group, 0);
    groupsPresent.set(item.group, groupsPresent.get(item.group) + 1);
  }
  const known = ORDER.filter((key) => groupsPresent.has(key));
  const unknown = [...groupsPresent.keys()].filter((key) => !ORDER.includes(key)).sort((a, b) => a.localeCompare(b, 'pl'));
  const groupKeys = [...known, ...unknown];

  const sortIndex = new Map(groupKeys.map((key, index) => [key, index]));
  items.sort((a, b) => {
    const ga = sortIndex.get(a.group);
    const gb = sortIndex.get(b.group);
    if (ga !== gb) return ga - gb;
    return pageSortKey(a.rel, a.group).localeCompare(pageSortKey(b.rel, b.group), 'pl');
  });

  fs.mkdirSync(outDirAbs, { recursive: true });

  const html = buildPageHtml({ items, groupKeys, counts: groupsPresent, generated, outName: out });
  fs.writeFileSync(path.join(outDirAbs, 'index.html'), html, 'utf8');

  const manifest = {
    generated: new Date().toISOString(),
    base: BASE_URL,
    count: items.length,
    sites: groupKeys.length,
    groups: groupKeys.map((key) => ({
      key,
      label: groupMeta(key).label,
      tag: groupMeta(key).tag,
      description: groupMeta(key).desc,
      root: key === '_root' ? BASE_URL : `${BASE_URL}${encodePath(key)}/`,
      pages: groupsPresent.get(key),
    })),
    items: items.map((item) => ({
      group: item.group,
      site: item.groupLabel,
      path: item.displayPath || './',
      url: item.url,
      title: item.title,
      ...(item.description ? { description: item.description } : {}),
      ...(item.redirect ? { redirect: item.redirect } : {}),
    })),
  };
  fs.writeFileSync(path.join(outDirAbs, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n', 'utf8');

  console.log(`lista stron: ${items.length} stron w ${groupKeys.length} projektach → ${path.join(out, 'index.html')}`);
  return 0;
}

process.exit(main());
