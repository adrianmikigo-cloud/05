/* ══════════════════════════════════════════════════════════════
   CITY REBORN — app
   Loads data/catalog.json (built by tools/city_reborn.py), renders the
   archive, and — when the local bridge is running — uploads photographs
   and asks it to generate the three restoration variants.
   ══════════════════════════════════════════════════════════════ */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const API = new URL('/api/', location.origin).href;

const I18N = {
  pl: {
    'nav.library': 'Biblioteka',
    'status.checking': 'sprawdzam generator…',
    'status.online': 'generator: {p}',
    'status.nokey': 'mostek · brak klucza',
    'status.offline': 'tryb archiwum',
    'hero.kicker': 'PROJEKT · REKONSTRUKCJA MIAST',
    'hero.title': 'Miasto,<br>które <em>wraca</em>',
    'hero.lead': 'Zdjęcie z ruin jest <strong>referencją, nie tematem</strong>. Zachowujemy kadr, oś ulicy, bryły i punkty orientacyjne — i pokazujemy to samo miejsce po odbudowie. Trzy warianty: historyczny, współczesny, przyszłość.',
    'hero.disclaimer': 'Wizualizacje AI to hipotezy odbudowy, nie dokumentacja konserwatorska.',
    'rules.1': 'ta sama perspektywa, ta sama ogniskowa',
    'rules.2': 'ten sam układ ulic i placów',
    'rules.3': 'te same bryły, dachy i punkty orientacyjne',
    'rules.4': 'żadnych nowych budynków w miejsce istniejących',
    'upload.kicker': 'WGRYWANIE / UPLOAD',
    'upload.drop': 'Przeciągnij zdjęcie archiwalne',
    'upload.or': 'albo kliknij, żeby wybrać plik (JPG / PNG / WebP)',
    'upload.ingest': 'Dodaj do archiwum',
    'upload.generate': 'Dodaj i wygeneruj 3 warianty',
    'field.city': 'Miasto',
    'field.district': 'Dzielnica',
    'field.date': 'Rok',
    'field.title': 'Tytuł',
    'lib.kicker': 'ARCHIWUM REFERENCJI',
    'lib.title': 'Płyty <em>zdjęciowe</em>',
    'lib.search': 'Szukaj: miasto, dzielnica, tytuł…',
    'lib.empty': 'Brak płyt dla tego filtra.',
    'lib.onlySourced': 'Tylko potwierdzone źródła',
    'lib.cityPages': 'Strony miast ↗',
    'lib.sourced': 'potwierdzone źródło',
    'lib.unsourced': 'źródło do potwierdzenia',
    'detail.download': 'Pobierz najwyższą rozdzielczość',
    'detail.dossier': 'Pobierz dossier',
    'detail.pack': 'Pobierz paczkę 3 wariantów',
    'detail.cityPage': 'Strona miasta ↗',
    'detail.story': 'Zobacz w FIVE VOICES ↗',
    'detail.map': 'Zobacz na mapie miasta ↗',
    'cmp.modeOriginal': 'Oryginał ↔ wariant',
    'cmp.modeVariants': 'Wariant ↔ wariant',
    'city.page': 'Miasto',
    'lib.cityPack': 'Paczka miasta ↓',
    'sort.default': 'Kolejność archiwum',
    'sort.yearAsc': 'Rok ↑',
    'sort.yearDesc': 'Rok ↓',
    'sort.district': 'Dzielnica',
    'sort.variants': 'Warianty ↓',
    'meta.history': 'Historia wariantów',
    'history.entry': '{model} · {when}',
    'history.reason': 'powód: {r}',
    'history.open': 'Zobacz zarchiwizowany plik',
    'history.none': 'Ten wariant nie był jeszcze nadpisywany.',
    'timeline.original': 'Zdjęcie {date}',
    'timeline.count': '{n} generacji',
    'detail.open': 'Otwórz plik ↗',
    'meta.source': 'Zdjęcie źródłowe',
    'meta.promptFile': 'Pobierz zamrożony prompt (JSON)',
    'source.open': 'Zobacz rekord w archiwum ↗',
    'source.known': 'Archiwum: {a} · {c}',
    'source.none': 'Brak potwierdzonego rekordu archiwalnego. To zdjęcie dostarczone przez użytkownika — link do archiwum dopiszemy, gdy tylko będzie znane. Dossier zawiera hash i pełną proweniencję.',
    'source.file': '{w}×{h} · {f} · {b}',
    'cmp.original': 'ORYGINAŁ',
    'cmp.hint': 'Przeciągnij suwak (lub użyj ← →), aby porównać. Klawisze 1–3 zmieniają wariant.',
    'meta.plate': 'Płyta',
    'meta.assign': 'Przypisanie',
    'meta.assignBtn': 'Zapisz',
    'meta.generate': 'Generowanie',
    'meta.provenance': 'Pochodzenie',
    'meta.prompt': 'Prompt wariantu',
    'foot.tag': 'rekonstrukcja miast z fotografii archiwalnej',
    'var.historical': 'Historyczna',
    'var.modern': 'Współczesna',
    'var.future': 'Przyszłość',
    'card.variants': '{n}/3 warianty',
    'plate.year': 'rok',
    'note.district': 'Przypisanie dzielnicy zapisuje się w data/plates.json.',
    'note.static': 'Tryb archiwum: galeria, porównanie i pobieranie działają. Generowanie wymaga mostka: <code>python3 tools/city_reborn_server.py</code> + klucz modelu (patrz README).',
    'note.nokey': 'Mostek działa, ale nie ma klucza modelu — ustaw GEMINI_API_KEY / OPENAI_API_KEY / ComfyUI i uruchom mostek ponownie.',
    'note.ready': 'Wariant gotowy. Możesz wygenerować ponownie (nadpisze plik).',
    'note.pending': 'Brak wariantu — wygeneruj go modelem.',
    'note.working': 'Generowanie… to może potrwać do minuty na wariant.',
    'note.done': 'Gotowe. Katalog odświeżony.',
    'note.uploaded': 'Dodano płytę: {id}.',
    'cmdfile': 'Ten sam efekt z terminala:',
    'meta.empty': '—',
    'assign.saved': 'Zapisano przypisanie.',
    'err.generic': 'Błąd: {e}',
  },
  en: {
    'nav.library': 'Library',
    'status.checking': 'checking generator…',
    'status.online': 'generator: {p}',
    'status.nokey': 'bridge · no model key',
    'status.offline': 'archive mode',
    'hero.kicker': 'PROJECT · CITY RECONSTRUCTION',
    'hero.title': 'The city<br>that <em>came back</em>',
    'hero.lead': 'The ruined photograph is a <strong>reference, not the subject</strong>. We keep the framing, the street axis, the building masses and the landmarks — and show the same place after rebuilding. Three variants: historical, modern, future.',
    'hero.disclaimer': 'AI visualisations are hypotheses of rebuilding, not conservation documentation.',
    'rules.1': 'same viewpoint, same focal length',
    'rules.2': 'same street and square layout',
    'rules.3': 'same masses, roofs and landmarks',
    'rules.4': 'no new buildings where buildings stood',
    'upload.kicker': 'UPLOAD',
    'upload.drop': 'Drop an archival photograph',
    'upload.or': 'or click to pick a file (JPG / PNG / WebP)',
    'upload.ingest': 'Add to archive',
    'upload.generate': 'Add and generate 3 variants',
    'field.city': 'City',
    'field.district': 'District',
    'field.date': 'Year',
    'field.title': 'Title',
    'lib.kicker': 'REFERENCE ARCHIVE',
    'lib.title': 'The <em>plates</em>',
    'lib.search': 'Search: city, district, title…',
    'lib.empty': 'No plates for this filter.',
    'lib.onlySourced': 'Confirmed sources only',
    'lib.cityPages': 'City pages ↗',
    'lib.sourced': 'confirmed source',
    'lib.unsourced': 'source to be confirmed',
    'detail.download': 'Download highest resolution',
    'detail.dossier': 'Download dossier',
    'detail.pack': 'Download the 3-variant pack',
    'detail.cityPage': 'City page ↗',
    'detail.story': 'See it in FIVE VOICES ↗',
    'detail.map': 'Open in the city map ↗',
    'cmp.modeOriginal': 'Original ↔ variant',
    'cmp.modeVariants': 'Variant ↔ variant',
    'city.page': 'City',
    'lib.cityPack': 'City pack ↓',
    'sort.default': 'Archive order',
    'sort.yearAsc': 'Year ↑',
    'sort.yearDesc': 'Year ↓',
    'sort.district': 'District',
    'sort.variants': 'Variants ↓',
    'meta.history': 'Variant history',
    'history.entry': '{model} · {when}',
    'history.reason': 'reason: {r}',
    'history.open': 'Open the archived file',
    'history.none': 'This variant has not been overwritten yet.',
    'timeline.original': 'Photo {date}',
    'timeline.count': '{n} generations',
    'detail.open': 'Open file ↗',
    'meta.source': 'Source photograph',
    'meta.promptFile': 'Download frozen prompt (JSON)',
    'source.open': 'See the archive record ↗',
    'source.known': 'Archive: {a} · {c}',
    'source.none': 'No confirmed archival record yet. This photograph was supplied by the user — the archive link will be added as soon as it is known. The dossier carries the hash and the full provenance.',
    'source.file': '{w}×{h} · {f} · {b}',
    'cmp.original': 'ORIGINAL',
    'cmp.hint': 'Drag the handle (or use ← →) to compare. Keys 1–3 switch variant.',
    'meta.plate': 'Plate',
    'meta.assign': 'Assignment',
    'meta.assignBtn': 'Save',
    'meta.generate': 'Generation',
    'meta.provenance': 'Provenance',
    'meta.prompt': 'Variant prompt',
    'foot.tag': 'rebuilding cities from archival photography',
    'var.historical': 'Historical',
    'var.modern': 'Modern',
    'var.future': 'Future',
    'card.variants': '{n}/3 variants',
    'plate.year': 'year',
    'note.district': 'The district assignment is written to data/plates.json.',
    'note.static': 'Archive mode: gallery, comparison and downloads work. Generation needs the bridge: <code>python3 tools/city_reborn_server.py</code> plus a model key (see README).',
    'note.nokey': 'The bridge is up but no model key is set — export GEMINI_API_KEY / OPENAI_API_KEY / ComfyUI and restart it.',
    'note.ready': 'Variant ready. You can regenerate it (overwrites the file).',
    'note.pending': 'Variant missing — generate it with a model.',
    'note.working': 'Generating… this can take up to a minute per variant.',
    'note.done': 'Done. Catalogue refreshed.',
    'note.uploaded': 'Plate added: {id}.',
    'cmdfile': 'Same thing from a terminal:',
    'meta.empty': '—',
    'assign.saved': 'Assignment saved.',
    'err.generic': 'Error: {e}',
  },
};

const state = {
  lang: 'pl',
  catalog: null,
  bridge: { online: false, providers: [], ready: 0 },
  filter: { city: '', district: '', q: '', onlySourced: false, sort: 'default' },
  current: { plate: null, variant: 'historical' },
  compare: 50,
  compareMode: 'original',          // original | variants
  sides: { left: 'historical', right: 'modern' },
  pending: { file: null, meta: null, url: null },
};

const t = (key, vars = {}) => {
  const dict = I18N[state.lang] || I18N.pl;
  let out = dict[key] ?? I18N.pl[key] ?? key;
  for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, v);
  return out;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const asset = (rel, version = '') => {
  if (!rel) return '';
  const path = String(rel).replace(/^\.?\//, '');
  const url = /^https?:/.test(path)
    ? path
    : /^city-reborn\/(?:source|restored)\//.test(path)
      ? 'https://adrianmikigo-cloud.github.io/04/' + path
      : new URL('../' + path, location.href).href;
  return url + (version ? `?v=${version}` : '');
};
// the catalogue timestamp busts the image cache; links that point at a *file*
// (downloads, "open file", tests) stay clean — only <img> sources get the tag
const imgSrc = (rel) => asset(rel, cacheVer());
const fmtDur = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
const fmtBytes = (b) => (!b ? '—' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);
const placeOf = (plate, lang = state.lang) => {
  const city = state.catalog?.cities?.[plate.city] || {};
  const district = state.catalog?.districts?.[plate.district] || {};
  const c = city[lang] || city.en || plate.city || '';
  const d = district[lang] || district.en || plate.district || '';
  return [c, d].filter(Boolean).join(' · ');
};
const titleOf = (plate, lang = state.lang) => plate.title?.[lang] || plate.title?.pl || plate.title?.en || plate.id;

/* ── language ───────────────────────────────────────────────── */
function applyLang() {
  document.documentElement.lang = state.lang;
  $('#lang').textContent = state.lang === 'pl' ? 'EN' : 'PL';
  $$('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  renderRules();
  renderStatus();
  renderFilters();
  renderGrid();
  if (state.current.plate) renderDetail();
  renderUploadHint();
}

/* ── catalog ────────────────────────────────────────────────── */
async function loadCatalog() {
  const res = await fetch('data/catalog.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`catalog.json ${res.status}`);
  state.catalog = await res.json();
}

function renderRules() {
  $('#rules').innerHTML = ['rules.1', 'rules.2', 'rules.3', 'rules.4']
    .map((k) => `<li>${esc(t(k))}</li>`).join('');
}

function renderStatus() {
  const el = $('#status');
  if (!state.bridge.checked) { el.dataset.state = 'checking'; $('span', el).textContent = t('status.checking'); return; }
  if (state.bridge.online && state.bridge.providers.length) {
    el.dataset.state = 'online';
    $('span', el).textContent = t('status.online', { p: state.bridge.providers.join(' + ') });
  } else if (state.bridge.online) {
    el.dataset.state = 'nokey';
    $('span', el).textContent = t('status.nokey');
  } else {
    el.dataset.state = 'offline';
    $('span', el).textContent = t('status.offline');
  }
}

function optionsFor(map, selected, allLabel) {
  const entries = Object.entries(map || {});
  const head = `<option value="">${esc(allLabel)}</option>`;
  return head + entries.map(([id, v]) => {
    const label = v[state.lang] || v.en || v.pl || id;
    return `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(label)}</option>`;
  }).join('');
}

function renderFilters() {
  if (!state.catalog) return;
  const disabled = state.catalog.plates.length < 2;
  $('#filterCity').innerHTML = optionsFor(state.catalog.cities, state.filter.city, state.lang === 'pl' ? 'Wszystkie miasta' : 'All cities');
  $('#filterDistrict').innerHTML = optionsFor(state.catalog.districts, state.filter.district, state.lang === 'pl' ? 'Wszystkie dzielnice' : 'All districts');
  $('#fCity').innerHTML = optionsFor(state.catalog.cities, $('#fCity').value || 'warsaw', '—');
  $('#fDistrict').innerHTML = optionsFor(state.catalog.districts, $('#fDistrict').value || 'inne', '—');
  $('#filterCity').disabled = disabled;
  $('#filterDistrict').disabled = disabled;
}

function filteredPlates() {
  const { city, district, q } = state.filter;
  const needle = q.trim().toLowerCase();
  const plates = state.catalog.plates.filter((p) => {
    if (city && p.city !== city) return false;
    if (district && p.district !== district) return false;
    if (state.filter.onlySourced && !p.sourceUrl) return false;
    if (!needle) return true;
    return [p.id, titleOf(p, 'pl'), titleOf(p, 'en'), placeOf(p), p.date, p.sourceArchive]
      .join(' ').toLowerCase().includes(needle);
  });
  const year = (p) => Number(String(p.date || '').match(/\d{4}/)?.[0] || 0);
  const sorted = [...plates];
  if (state.filter.sort === 'year-asc') sorted.sort((a, b) => year(a) - year(b));
  if (state.filter.sort === 'year-desc') sorted.sort((a, b) => year(b) - year(a));
  if (state.filter.sort === 'district') sorted.sort((a, b) => String(a.district).localeCompare(String(b.district), 'pl'));
  if (state.filter.sort === 'variants') sorted.sort((a, b) => (b.ready || 0) - (a.ready || 0));
  return sorted;
}

const cacheVer = () => (state.catalog && state.catalog.generated ? state.catalog.generated.replace(/[^0-9]/g, '').slice(0, 12) : '');

function renderGrid() {
  if (!state.catalog) return;
  const plates = filteredPlates();
  $('#libCount').textContent = `${plates.length} / ${state.catalog.plates.length}`;
  $('#empty').hidden = plates.length > 0;
  $('#grid').innerHTML = plates.map((p) => {
    const thumb = imgSrc(p.sourceThumb || p.source);
    const strip = p.variants.filter((v) => v.status === 'ready' && (v.thumb || v.file))
      .map((v) => `<span class="card-variant" data-key="${esc(v.key)}">
        <img src="${esc(imgSrc(v.thumb || v.file))}" alt="${esc(titleOf(p))} — ${esc(v.label)}" loading="lazy" decoding="async">
        <small>${esc(t('var.' + v.key))}</small></span>`).join('');
    return `<button class="card" data-plate="${esc(p.id)}" aria-label="${esc(titleOf(p))}">
      <span class="card-media">
        <span class="card-year">${esc(p.date || '—')}</span>
        <img src="${esc(thumb)}" alt="${esc(titleOf(p))} — ${esc(p.date || '')}" loading="lazy" decoding="async">
        <span class="card-badge">${esc(t('card.variants', { n: p.ready }))}</span>
      </span>
      ${strip ? `<span class="card-variants">${strip}</span>` : ''}
      <span class="card-body">
        <span class="card-place">${esc(placeOf(p))}<span class="src-dot ${p.sourceUrl ? 'ok' : ''}" title="${esc(t(p.sourceUrl ? 'lib.sourced' : 'lib.unsourced'))}" aria-label="${esc(t(p.sourceUrl ? 'lib.sourced' : 'lib.unsourced'))}"></span></span>
        <span class="card-title">${esc(titleOf(p))}</span>
        <span class="card-meta"><span>${esc(p.sourceMeta.width)}×${esc(p.sourceMeta.height)}</span><span>${esc(p.sourceMeta.orientation)}</span><span>${esc(p.id)}</span></span>
      </span>
    </button>`;
  }).join('');
}

/* ── detail ─────────────────────────────────────────────────── */
function plateById(id) { return state.catalog?.plates.find((p) => p.id === id) || null; }

function openPlate(id, { push = true } = {}) {
  const plate = plateById(id);
  if (!plate) return;
  state.current.plate = plate;
  const firstReady = plate.variants.find((v) => v.status === 'ready') || plate.variants[0];
  state.current.variant = firstReady.key;
  renderDetail();
  $('#detail').classList.add('open');
  $('#detail').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  if (push && location.hash !== `#/plate/${id}`) history.pushState({ plate: id }, '', `#/plate/${id}`);
  $('#back').focus({ preventScroll: true });
}

function closePlate() {
  $('#detail').classList.remove('open');
  $('#detail').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  state.current.plate = null;
  if (location.hash.startsWith('#/plate/')) history.pushState({}, '', '#library');
}

function variantOf(plate, key) { return plate.variants.find((v) => v.key === key) || plate.variants[0]; }

function readyVariants(plate) {
  return (plate?.variants || []).filter((v) => v.status === 'ready' && v.file);
}

function compareSides(plate) {
  // variant ↔ variant needs two ready restorations; fall back to original ↔ variant
  const ready = readyVariants(plate);
  if (state.compareMode !== 'variants' || ready.length < 2) {
    const variant = variantOf(plate, state.current.variant);
    return { mode: 'original', base: variant, over: null };
  }
  const pick = (preferred) => ready.find((v) => v.key === preferred) || null;
  let left = pick(state.sides.left) || ready[0];
  let right = pick(state.sides.right) || ready.find((v) => v.key !== left.key) || ready[1];
  if (right.key === left.key) right = ready.find((v) => v.key !== left.key) || right;
  return { mode: 'variants', base: right, over: left };
}

function renderTimeline(plate) {
  const host = $('#timeline');
  if (!host) return;
  const ready = readyVariants(plate);
  const steps = [
    { key: 'original', label: t('timeline.original', { date: plate.date || '—' }), state: 'original' },
    ...ready.map((v) => ({ key: v.key, label: t('var.' + v.key), state: 'ready' })),
  ];
  host.innerHTML = steps.map((step, i) => `
    <button class="tl-step" data-step="${esc(step.key)}" data-state="${step.state}"
      aria-current="${step.key === state.current.variant ? 'true' : 'false'}"
      title="${esc(step.label)}">
      <span class="tl-dot" aria-hidden="true"></span>
      <span class="tl-label">${esc(step.label)}</span>
      ${i < steps.length - 1 ? '<span class="tl-line" aria-hidden="true"></span>' : ''}
    </button>`).join('');
  const generations = Object.values(plate.history || {}).reduce((n, list) => n + (list?.length || 0), 0);
  host.setAttribute('title', t('timeline.count', { n: generations }));
}

function renderHistory(plate) {
  const box = $('#historyBox');
  const host = $('#dHistory');
  if (!box || !host) return;
  const history = plate.history || {};
  const keys = Object.keys(history).filter((k) => history[k]?.length);
  if (!keys.length) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  host.innerHTML = keys.map((key) => `
    <div class="hist-group">
      <b>${esc(t('var.' + key))}</b>
      <ol>${history[key].map((item) => `
        <li>
          <span class="hist-meta">${esc(t('history.entry', { model: item.model || '—', when: (item.supersededAt || '').replace('T', ' ').replace('Z', ' UTC') }))}</span>
          ${item.reason ? `<span class="hist-reason">${esc(t('history.reason', { r: item.reason }))}</span>` : ''}
          ${item.archived ? `<a class="hist-link" href="${esc(asset(item.archived))}" target="_blank" rel="noopener" data-i18n="history.open">${esc(t('history.open'))}</a>` : ''}
        </li>`).join('')}
      </ol>
    </div>`).join('');
}

function renderCmpModes(plate) {
  const ready = readyVariants(plate);
  const modes = $('#cmpModes');
  if (!modes) return;
  modes.querySelectorAll('.mode').forEach((b) => {
    const allowed = b.dataset.mode === 'original' || ready.length >= 2;
    b.hidden = !allowed;
    b.setAttribute('aria-pressed', String(state.compareMode === b.dataset.mode || (!allowed && b.dataset.mode === 'original')));
  });
  const both = state.compareMode === 'variants' && ready.length >= 2;
  const opts = (selected, exclude) => ready.map((v) => {
    const disabled = exclude && v.key === exclude ? ' disabled' : '';
    return `<option value="${esc(v.key)}"${v.key === selected ? ' selected' : ''}${disabled}>${esc(t('var.' + v.key))}</option>`;
  }).join('');
  const sides = compareSides(plate);
  const leftSel = $('#cmpLeft');
  const rightSel = $('#cmpRight');
  if (leftSel && rightSel) {
    leftSel.hidden = !both; rightSel.hidden = !both;
    if (both) {
      leftSel.innerHTML = opts(sides.over?.key, sides.base?.key);
      rightSel.innerHTML = opts(sides.base?.key, sides.over?.key);
      leftSel.setAttribute('aria-label', state.lang === 'pl' ? 'Lewy wariant' : 'Left variant');
      rightSel.setAttribute('aria-label', state.lang === 'pl' ? 'Prawy wariant' : 'Right variant');
    }
  }
  const cmpBody = $('#cmp');
  cmpBody.setAttribute('aria-label', both
    ? (state.lang === 'pl' ? 'Porównanie wariantów odbudowy' : 'Comparison of rebuilding variants')
    : (state.lang === 'pl' ? 'Porównanie ORIGINAL / RESTORED' : 'ORIGINAL / RESTORED comparison'));
}

function renderDetail() {
  const plate = state.current.plate;
  if (!plate) return;
  const variant = variantOf(plate, state.current.variant);
  $('#dPlace').textContent = `${placeOf(plate)}${plate.date ? ' · ' + plate.date : ''}`;
  $('#dTitle').textContent = titleOf(plate);

  const restored = variant.status === 'ready' ? asset(variant.file) : '';
  const source = asset(plate.source);
  const cmp = $('#cmp');
  const sides = compareSides(plate);
  const both = sides.mode === 'variants';
  const aspect = plate.sourceMeta.aspect || 1.5;
  cmp.style.setProperty('--cmp-aspect', String(aspect));
  if (both) {
    $('#cmpBase').src = imgSrc(sides.base.file);
    $('#cmpBase').alt = `${titleOf(plate)} — ${sides.base.label}`;
    $('#cmpSource').src = imgSrc(sides.over.file);
    $('#cmpSource').alt = `${titleOf(plate)} — ${sides.over.label}`;
    $('#cmpTagLeft').textContent = sides.over.label.toUpperCase();
    $('#cmpTagRight').textContent = sides.base.label.toUpperCase();
  } else {
    $('#cmpBase').src = restored ? imgSrc(variant.file) : imgSrc(plate.source);
    $('#cmpBase').alt = `${titleOf(plate)} — ${variant.label}`;
    $('#cmpSource').src = imgSrc(plate.source);
    $('#cmpSource').alt = `${titleOf(plate)} — original`;
    $('#cmpTagLeft').textContent = t('cmp.original');
    $('#cmpTagRight').textContent = variant.status === 'ready' ? variant.label.toUpperCase() : 'NO VARIANT';
  }
  cmp.classList.toggle('no-compare', both ? false : variant.status !== 'ready');
  renderCmpModes(plate);
  setCompare(state.compare);

  $('#variants').innerHTML = plate.variants.map((v) => `
    <button class="variant" role="tab" data-variant="${esc(v.key)}" data-state="${esc(v.status)}"
      aria-selected="${v.key === variant.key}">
      <b>${esc(v.key === 'historical' ? 'A' : v.key === 'modern' ? 'B' : 'C')} · ${esc(t('var.' + v.key))}</b>
      <small>${esc(v.label)}</small>
    </button>`).join('');

  const dl = $('#dDownload');
  if (restored) { dl.href = restored; dl.setAttribute('download', `${plate.id}-${variant.key}.png`); dl.removeAttribute('aria-disabled'); }
  else { dl.removeAttribute('href'); dl.setAttribute('aria-disabled', 'true'); }
  $('#dOpen').href = restored || source;
  const cityLink = $('#dCityPage');
  if (cityLink) {
    cityLink.href = new URL(`miasto/${encodeURIComponent(plate.city)}/`, location.href).href;
    cityLink.hidden = false;
  }
  // story link: only when the plate records the atlas place it belongs to
  const storyLink = $('#dStory');
  if (storyLink) {
    if (plate.storyPlace) {
      storyLink.href = new URL(`../cinematic/?place=${encodeURIComponent(plate.storyPlace)}`, location.href).href;
      storyLink.hidden = false;
    } else { storyLink.hidden = true; storyLink.removeAttribute('href'); }
  }
  // map link: only when the plate is anchored in WARSAW MAP's locations
  const mapLink = $('#dMap');
  if (mapLink) {
    if (plate.mapPlace) {
      mapLink.href = new URL(`../warsaw-map/?place=${encodeURIComponent(plate.mapPlace)}`, location.href).href;
      mapLink.hidden = false;
    } else { mapLink.hidden = true; mapLink.removeAttribute('href'); }
  }
  const pack = $('#dPack');
  if (pack) {
    pack.setAttribute('download', packFileName(plate));
    pack.classList.toggle('disabled', readyVariants(plate).length === 0);
    pack.classList.toggle('busy', false);
  }

  renderTimeline(plate);
  renderHistory(plate);

  // provenance: the dossier is written by `publish`, the prompt file by `generate`
  const dossierHref = asset(plate.dossier || `data/provenance/${plate.id}.json`);
  for (const id of ['#dDossier', '#dDossier2']) { const a = $(id); if (a) a.href = dossierHref; }
  const promptFile = $('#dPromptFile');
  if (promptFile) {
    if (variant.promptFile || variant.status === 'ready') {
      promptFile.href = asset(variant.promptFile || `data/prompts/${plate.id}/${variant.key}.json`);
      promptFile.hidden = false;
    } else { promptFile.hidden = true; promptFile.removeAttribute('href'); }
  }

  // source photograph + archive record (only what is actually recorded)
  const src = $('#dSource');
  if (src) {
    const sMeta = plate.sourceMeta || {};
    src.innerHTML = `
      <img src="${esc(imgSrc(plate.sourceThumb || plate.source))}" alt="${esc(titleOf(plate))} — ${esc(state.lang === 'pl' ? 'zdjęcie źródłowe' : 'source photograph')}" loading="lazy" decoding="async">
      <p class="mono">${esc(t('source.file', { w: sMeta.width, h: sMeta.height, f: String(sMeta.format || '').toUpperCase(), b: fmtBytes(sMeta.bytes) }))}</p>`;
  }
  const srcLink = $('#dSourceLink');
  const srcNote = $('#dSourceNote');
  if (srcLink && srcNote) {
    if (plate.sourceUrl) {
      srcLink.href = plate.sourceUrl; srcLink.hidden = false;
      srcNote.textContent = plate.sourceArchive || plate.sourceCredit
        ? t('source.known', { a: plate.sourceArchive || '—', c: plate.sourceCredit || '—' }) : '';
    } else { srcLink.hidden = true; srcLink.removeAttribute('href'); srcNote.textContent = t('source.none'); }
    if (plate.sourceLicense) srcNote.textContent = `${srcNote.textContent} · ${plate.sourceLicense}`.trim();
  }

  const rows = [
    ['miasto / city', (state.catalog.cities[plate.city] || {})[state.lang] || plate.city],
    ['dzielnica / district', (state.catalog.districts[plate.district] || {})[state.lang] || plate.district],
    ['rok / year', plate.date || '—'],
    ['źródło / source', `${plate.sourceMeta.width}×${plate.sourceMeta.height} · ${plate.sourceMeta.format.toUpperCase()} · ${plate.sourceMeta.orientation}`],
    ['aspekt / aspect', `${plate.sourceMeta.aspect} : 1 · ${plate.sourceMeta.colour}`],
    ['rozmiar / size', fmtBytes(plate.sourceMeta.bytes)],
    ['sha256', plate.sourceMeta.sha256.slice(0, 20) + '…'],
    ['dodano / added', (plate.added || '').replace('T', ' ').replace('Z', ' UTC')],
  ];
  if (variant.status === 'ready') {
    rows.push(['wariant / variant', `${variant.label}`]);
    rows.push(['wynik / output', `${variant.meta.width}×${variant.meta.height} · ${fmtBytes(variant.meta.bytes)}`]);
    rows.push(['model', `${variant.model || '—'} (${variant.provider || '—'})`]);
    rows.push(['wygenerowano', (variant.generated || '').replace('T', ' ').replace('Z', ' UTC')]);
  }
  $('#dMeta').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  $('#dPrompt').textContent = variant.prompt || '—';

  $('#dCity').innerHTML = optionsFor(state.catalog.cities, plate.city, '—');
  $('#dDistrict').innerHTML = optionsFor(state.catalog.districts, plate.district, '—');
  $('#dDistrictNote').textContent = plate.districtNote || '';
  $('#dAssign').disabled = !state.bridge.online;
  $('#dAssign').title = state.bridge.online ? '' : t('note.static').replace(/<[^>]+>/g, '');

  renderGenerateBox(plate, variant);
}

function renderGenerateBox(plate, variant) {
  const box = $('#dGenerate');
  const note = $('#dGenNote');
  const canGenerate = state.bridge.online && state.bridge.providers.length > 0;
  box.innerHTML = plate.variants.map((v) => `
    <button class="btn mini" data-generate="${esc(v.key)}" ${canGenerate ? '' : 'disabled'}>
      ${v.status === 'ready' ? '↻' : '✦'} ${esc(v.key === 'historical' ? 'A' : v.key === 'modern' ? 'B' : 'C')}
    </button>`).join('');
  if (!state.bridge.online) {
    note.className = 'note warn';
    note.innerHTML = t('note.static');
  } else if (!state.bridge.providers.length) {
    note.className = 'note warn';
    note.innerHTML = t('note.nokey');
  } else {
    note.className = 'note';
    note.textContent = variant.status === 'ready' ? t('note.ready') : t('note.pending');
  }
}

function setVariant(key) {
  const plate = state.current.plate;
  if (!plate) return;
  state.current.variant = key;
  renderDetail();
}

/* ── comparison slider ──────────────────────────────────────── */
function setCompare(pct) {
  state.compare = Math.max(0, Math.min(100, pct));
  const line = $('#cmpLine');
  const over = $('#cmpOver');
  if (!line || !over) return;
  const hide = $('#cmp').classList.contains('no-compare');
  line.style.display = hide ? 'none' : '';
  over.style.display = hide ? 'none' : '';
  over.style.clipPath = `inset(0 ${100 - state.compare}% 0 0)`;
  line.style.left = `${state.compare}%`;
  $('#cmp').setAttribute('aria-valuenow', String(Math.round(state.compare)));
  $('#cmpTagRight').style.opacity = hide ? '0' : '';
}

function wireCompare() {
  const cmp = $('#cmp');
  let dragging = false;
  const update = (clientX) => {
    const rect = cmp.getBoundingClientRect();
    setCompare(((clientX - rect.left) / rect.width) * 100);
  };
  cmp.addEventListener('pointerdown', (e) => {
    if (cmp.classList.contains('no-compare')) return;
    dragging = true; cmp.setPointerCapture(e.pointerId); update(e.clientX);
  });
  cmp.addEventListener('pointermove', (e) => { if (dragging) update(e.clientX); });
  cmp.addEventListener('pointerup', () => { dragging = false; });
  cmp.addEventListener('pointercancel', () => { dragging = false; });
  cmp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setCompare(state.compare - 4); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setCompare(state.compare + 4); }
  });
}

/* ── export pack (client-side ZIP, no dependencies) ─────────── */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(files) {
  // files: [{ name, data: Uint8Array }] → a valid store-only ZIP (no compression)
  // The buffer is built with the page's own constructors: a Uint8Array from
  // another realm (an iframe, a test harness) writes through a different
  // DataView and silently corrupts offsets, so nothing is taken from outside.
  const Buf = Uint8Array;
  const encoder = new TextEncoder();
  const names = files.map((file) => encoder.encode(file.name));
  const localSize = files.reduce((n, f, i) => n + 30 + names[i].length + f.data.byteLength, 0);
  const centralSize = files.reduce((n, f, i) => n + 46 + names[i].length, 0);
  const out = new Buf(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 9;
  let cursor = 0;
  const offsets = [];
  files.forEach((file, i) => {
    const name = names[i];
    const data = file.data;
    offsets.push(cursor);
    view.setUint32(cursor, 0x04034b50, true);
    view.setUint16(cursor + 4, 20, true);      // version needed
    view.setUint16(cursor + 6, 0x0800, true);  // UTF-8 names
    view.setUint16(cursor + 8, 0, true);       // stored
    view.setUint16(cursor + 10, dosTime, true);
    view.setUint16(cursor + 12, dosDate, true);
    view.setUint32(cursor + 14, crc32(data), true);
    view.setUint32(cursor + 18, data.byteLength, true);
    view.setUint32(cursor + 22, data.byteLength, true);
    view.setUint16(cursor + 26, name.length, true);
    out.set(name, cursor + 30);
    out.set(data, cursor + 30 + name.length);
    cursor += 30 + name.length + data.byteLength;
  });
  const cdStart = cursor;
  files.forEach((file, i) => {
    const name = names[i];
    const data = file.data;
    view.setUint32(cursor, 0x02014b50, true);
    view.setUint16(cursor + 4, 20, true);      // version made by
    view.setUint16(cursor + 6, 20, true);      // version needed
    view.setUint16(cursor + 8, 0x0800, true);  // UTF-8 names
    view.setUint16(cursor + 10, 0, true);      // stored
    view.setUint16(cursor + 12, dosTime, true);
    view.setUint16(cursor + 14, dosDate, true);
    view.setUint32(cursor + 16, crc32(data), true);
    view.setUint32(cursor + 20, data.byteLength, true);
    view.setUint32(cursor + 24, data.byteLength, true);
    view.setUint16(cursor + 28, name.length, true);
    view.setUint16(cursor + 30, 0, true);      // extra length
    view.setUint16(cursor + 32, 0, true);      // comment length
    view.setUint16(cursor + 34, 0, true);      // disk start
    view.setUint16(cursor + 36, 0, true);      // internal attributes
    view.setUint32(cursor + 38, 0, true);      // external attributes
    view.setUint32(cursor + 42, offsets[i], true);  // local header offset
    out.set(name, cursor + 46);
    cursor += 46 + name.length;
  });
  const cdSize = cursor - cdStart;
  view.setUint32(cursor, 0x06054b50, true);
  view.setUint16(cursor + 8, files.length, true);
  view.setUint16(cursor + 10, files.length, true);
  view.setUint32(cursor + 12, cdSize, true);
  view.setUint32(cursor + 16, cdStart, true);
  return new Blob([out], { type: 'application/zip' });
}

function packFileName(plate) {
  return `${plate.id}-pack.zip`;
}

function cityPackFileName(city) {
  return `${city}-city-pack.zip`;
}

async function buildCityPack(city) {
  const plates = state.catalog.plates.filter((p) => p.city === city);
  const index = {
    schema: 'city-reborn/city-pack@1',
    city,
    cityLabel: (state.catalog.cities[city] || {})[state.lang] || city,
    generated: new Date().toISOString(),
    disclaimer: 'AI reconstructions are hypotheses of rebuilding, not conservation documentation.',
    plates: plates.map((p) => ({
      id: p.id,
      title: p.title,
      place: p.place,
      date: p.date,
      source: p.source,
      sourceUrl: p.sourceUrl || '',
      sourceArchive: p.sourceArchive || '',
      sourceLicense: p.sourceLicense || '',
      variants: readyVariants(p).map((v) => ({ key: v.key, file: v.file, model: v.model, generated: v.generated })),
      dossier: p.dossier || `data/provenance/${p.id}.json`,
    })),
  };
  const files = [{ name: 'index.json', data: new TextEncoder().encode(JSON.stringify(index, null, 2)) }];
  for (const plate of plates) {
    for (const variant of readyVariants(plate)) {
      const res = await fetch(asset(variant.file));
      if (!res.ok) continue;
      files.push({ name: `${plate.id}/${variant.key}.png`, data: new Uint8Array(await res.arrayBuffer()) });
    }
    const dossierHref = asset(plate.dossier || `data/provenance/${plate.id}.json`);
    const res = await fetch(dossierHref);
    if (res.ok) files.push({ name: `${plate.id}/dossier.json`, data: new Uint8Array(await res.arrayBuffer()) });
  }
  files.push({
    name: 'README.txt',
    data: new TextEncoder().encode(
      `CITY REBORN — ${index.cityLabel} (${plates.length} płyt)\n\n` +
      `Każdy folder to jedna płyta: 3 warianty odbudowy + dossier.json z hashami, modelami i promprami.\n` +
      `index.json zbiera rekordy źródłowe całego miasta.\n\n` +
      `Wizualizacje AI to hipotezy odbudowy, nie dokumentacja konserwatorska.\n` +
      `AI reconstructions are hypotheses of rebuilding, not conservation documentation.\n`),
  });
  return zipStore(files);
}

async function buildPack(plate) {
  const files = [];
  const ready = readyVariants(plate);
  for (const variant of ready) {
    const res = await fetch(asset(variant.file));
    if (!res.ok) continue;
    files.push({ name: `${plate.id}-${variant.key}.png`, data: new Uint8Array(await res.arrayBuffer()) });
  }
  const res = await fetch(asset(plate.dossier || `data/provenance/${plate.id}.json`));
  if (res.ok) {
    files.push({ name: `${plate.id}-dossier.json`, data: new Uint8Array(await res.arrayBuffer()) });
  }
  files.push({
    name: 'README.txt',
    data: new TextEncoder().encode(
      `${plate.title?.pl || plate.id}\n${plate.title?.en || ''}\n\n` +
      `Miasto / city: ${plate.place || plate.city}\nRok / year: ${plate.date || '—'}\n` +
      `Zdjęcie źródłowe / source: ${plate.source}\n` +
      (plate.sourceUrl ? `Rekord w archiwum / archive record: ${plate.sourceUrl}\n` : '') +
      (plate.sourceArchive ? `Archiwum / archive: ${plate.sourceArchive}\n` : '') +
      (plate.sourceLicense ? `Licencja / licence: ${plate.sourceLicense}\n` : '') +
      `\nWarianty / variants: ${ready.map((v) => v.key).join(', ')}\n` +
      `\nDossier (${plate.id}-dossier.json) zawiera hashe, modele i zamrożone prompty.\n` +
      `Wizualizacje AI to hipotezy odbudowy, nie dokumentacja konserwatorska.\n` +
      `AI reconstructions are hypotheses of rebuilding, not conservation documentation.\n`),
  });
  return zipStore(files);
}

async function downloadPack(link, plate) {
  const original = link.textContent;
  link.removeAttribute('href');
  link.setAttribute('aria-busy', 'true');
  link.textContent = state.lang === 'pl' ? 'Pakuję…' : 'Packing…';
  try {
    const blob = await buildPack(plate);
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', packFileName(plate));
    link.textContent = original;
    link.removeAttribute('aria-busy');
    link.click?.();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    link.textContent = state.lang === 'pl' ? 'Paczka nieudana' : 'Pack failed';
    console.error('[city-reborn] pack', err);
  }
}

/* ── bridge ─────────────────────────────────────────────────── */
async function detectBridge() {
  state.bridge.checked = true;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1800);
    const res = await fetch(API + 'health', { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    state.bridge = { checked: true, online: true, providers: data.providers || [], ready: data.ready || 0 };
  } catch {
    state.bridge = { checked: true, online: false, providers: [], ready: 0 };
  }
  renderStatus();
  renderUploadHint();
  if (state.current.plate) renderDetail();
}

async function api(path, options = {}) {
  const res = await fetch(API + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || `${res.status}`);
  return data;
}

/* ── upload ─────────────────────────────────────────────────── */
function renderUploadHint() {
  const hint = $('#dropHint');
  if (!hint) return;
  if (state.bridge.online && state.bridge.providers.length) {
    hint.innerHTML = `${esc(state.lang === 'pl' ? 'Mostek gotowy — pliki trafią do archiwum i od razu do generatora.' : 'Bridge ready — files go straight into the archive and the generator.')}`;
    return;
  }
  if (state.bridge.online) { hint.innerHTML = t('note.nokey'); return; }
  hint.innerHTML = t('note.static');
}

function readFileMeta(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ url, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ url, width: 0, height: 0 });
    img.src = url;
  });
}

async function pickFile(file) {
  if (!file) return;
  state.pending.file = file;
  state.pending.meta = await readFileMeta(file);
  const aspect = state.pending.meta.height ? (state.pending.meta.width / state.pending.meta.height).toFixed(3) : '—';
  $('#uploadPreview').hidden = false;
  $('#uploadPreview').innerHTML = `
    <img src="${state.pending.meta.url}" alt="podgląd / preview">
    <div><b>${esc(file.name)}</b>
      ${state.pending.meta.width}×${state.pending.meta.height} · ${aspect}:1 · ${fmtBytes(file.size)}<br>
      ${esc(state.bridge.online ? (state.lang === 'pl' ? 'gotowe do wysłania' : 'ready to upload') : t('cmdfile'))}
      ${state.bridge.online ? '' : `<code>python3 tools/city_reborn.py ingest "${esc(file.name)}" --city ${esc($('#fCity').value || 'warsaw')} --district ${esc($('#fDistrict').value || 'inne')} --date ${esc($('#fDate').value || '')}</code>`}
    </div>`;
  const canSend = state.bridge.online;
  $('#ingest').disabled = !canSend;
  $('#generateQueued').disabled = !canSend || !state.bridge.providers.length;
  $('#uploadCount').textContent = canSend ? 'READY' : 'LOCAL';
}

async function ingest(generate) {
  if (!state.pending.file) return;
  const form = new FormData();
  form.append('file', state.pending.file);
  form.append('city', $('#fCity').value || 'warsaw');
  form.append('district', $('#fDistrict').value || 'inne');
  form.append('date', $('#fDate').value || '');
  const title = $('#fTitle').value.trim();
  form.append('titlePl', title);
  form.append('titleEn', title);
  $('#ingest').disabled = true;
  $('#generateQueued').disabled = true;
  $('#dropHint').textContent = state.lang === 'pl' ? 'Wysyłam…' : 'Uploading…';
  try {
    const out = await api('ingest', { method: 'POST', body: form });
    await loadCatalog();
    renderFilters(); renderGrid();
    openPlate(out.plate);
    $('#dropHint').innerHTML = esc(t('note.uploaded', { id: out.plate }));
    if (generate) await generateVariants(out.plate, 'all');
  } catch (err) {
    $('#dropHint').innerHTML = esc(t('err.generic', { e: err.message }));
  } finally {
    $('#ingest').disabled = !state.bridge.online;
    $('#generateQueued').disabled = !state.bridge.online || !state.bridge.providers.length;
  }
}

async function generateVariants(plateId, variant) {
  const note = $('#dGenNote');
  if (note) { note.className = 'note'; note.textContent = t('note.working'); }
  $$('#dGenerate .btn').forEach((b) => { b.disabled = true; });
  try {
    await api('generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: plateId, variant, force: true }),
    });
    await loadCatalog();
    state.current.plate = plateById(plateId);
    renderGrid(); renderDetail();
    if (note) { note.className = 'note'; note.textContent = t('note.done'); }
    state.bridge.ready = state.catalog.stats.readyVariants;
  } catch (err) {
    if (note) { note.className = 'note warn'; note.textContent = t('err.generic', { e: err.message }); }
    else { $('#dropHint').innerHTML = esc(t('err.generic', { e: err.message })); }
  } finally {
    if (state.current.plate) renderDetail();
  }
}

/* ── wiring ─────────────────────────────────────────────────── */
function wire() {
  $('#lang').addEventListener('click', () => {
    state.lang = state.lang === 'pl' ? 'en' : 'pl';
    try { localStorage.setItem('cr-lang', state.lang); } catch { /* private mode */ }
    applyLang();
  });

  $('#filterCity').addEventListener('change', (e) => {
    state.filter.city = e.target.value;
    const link = $('#cityPagesLink');
    if (link) link.href = state.filter.city ? `miasto/${encodeURIComponent(state.filter.city)}/` : 'miasto/warsaw/';
    renderGrid();
  });
  $('#filterDistrict').addEventListener('change', (e) => { state.filter.district = e.target.value; renderGrid(); });
  $('#search').addEventListener('input', (e) => { state.filter.q = e.target.value; renderGrid(); });
  $('#onlySourced').addEventListener('change', (e) => { state.filter.onlySourced = e.target.checked; renderGrid(); });
  $('#sortBy').addEventListener('change', (e) => { state.filter.sort = e.target.value; renderGrid(); });
  $('#cityPackLink').addEventListener('click', async (e) => {
    e.preventDefault();
    const city = state.filter.city || (state.catalog.plates[0] || {}).city;
    if (!city) return;
    const link = e.currentTarget;
    if (link.getAttribute('aria-busy') === 'true') return;
    const original = link.textContent;
    link.setAttribute('aria-busy', 'true');
    link.textContent = state.lang === 'pl' ? 'Pakuję miasto…' : 'Packing city…';
    try {
      const blob = await buildCityPack(city);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = cityPackFileName(city);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      link.textContent = original;
    } catch (err) {
      link.textContent = state.lang === 'pl' ? 'Paczka nieudana' : 'Pack failed';
      console.error('[city-reborn] city pack', err);
    } finally {
      link.removeAttribute('aria-busy');
    }
  });

  $('#grid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-plate]');
    if (card) openPlate(card.dataset.plate);
  });
  $('#back').addEventListener('click', closePlate);
  $('#dPack').addEventListener('click', async (e) => {
    if (!state.current.plate) return;
    e.preventDefault();
    const link = e.currentTarget;
    if (link.getAttribute('aria-busy') === 'true') return;
    await downloadPack(link, state.current.plate);
  });
  $('#detail').addEventListener('click', (e) => { if (e.target.id === 'detail') closePlate(); });

  $('#variants').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-variant]');
    if (btn) { setVariant(btn.dataset.variant); }
  });
  $('#timeline').addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (!step || !state.current.plate) return;
    if (step.dataset.step === 'original') {
      // show the original full-frame: compare mode original with 0% restoration
      state.compareMode = 'original';
      setCompare(0);
      renderDetail();
      return;
    }
    state.compareMode = 'original';
    setVariant(step.dataset.step);
  });
  $('#cmpModes').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn || btn.hidden) return;
    state.compareMode = btn.dataset.mode;
    renderDetail();
  });
  const onSide = (key) => (e) => {
    state.sides[key] = e.target.value;
    renderDetail();
  };
  $('#cmpLeft').addEventListener('change', onSide('left'));
  $('#cmpRight').addEventListener('change', onSide('right'));
  $('#dGenerate').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-generate]');
    if (btn && state.current.plate) await generateVariants(state.current.plate.id, btn.dataset.generate);
  });
  $('#dAssign').addEventListener('click', async () => {
    if (!state.current.plate) return;
    try {
      await api('assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate: state.current.plate.id, city: $('#dCity').value, district: $('#dDistrict').value }),
      });
      await loadCatalog();
      state.current.plate = plateById(state.current.plate.id);
      renderGrid(); renderDetail();
      $('#dDistrictNote').textContent = t('assign.saved');
    } catch (err) {
      $('#dDistrictNote').textContent = t('err.generic', { e: err.message });
    }
  });

  // upload
  const drop = $('#drop');
  drop.addEventListener('click', () => $('#file').click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } });
  $('#file').addEventListener('change', (e) => pickFile(e.target.files[0]));
  ['dragenter', 'dragover'].forEach((evt) => drop.addEventListener(evt, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((evt) => drop.addEventListener(evt, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => pickFile(e.dataTransfer.files[0]));
  $('#ingest').addEventListener('click', () => ingest(false));
  $('#generateQueued').addEventListener('click', () => ingest(true));

  // keyboard
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if ($('#detail').classList.contains('open')) {
      if (e.key === 'Escape') closePlate();
      if (e.key === 'o' || e.key === 'O') {
        state.compareMode = 'original';
        setCompare(0);
        renderDetail();
      }
      if (e.key === 'c' || e.key === 'C') {
        const ready = readyVariants(state.current.plate);
        if (ready.length >= 2) { state.compareMode = state.compareMode === 'variants' ? 'original' : 'variants'; renderDetail(); }
      }
      if (['1', '2', '3'].includes(e.key) && state.current.plate) {
        const v = state.current.plate.variants[Number(e.key) - 1];
        if (v) setVariant(v.key);
      }
    }
  });

  window.addEventListener('popstate', route);
  wireCompare();
}

function route() {
  const match = location.hash.match(/^#\/plate\/(.+)$/);
  if (match && plateById(decodeURIComponent(match[1]))) openPlate(decodeURIComponent(match[1]), { push: false });
  else if ($('#detail').classList.contains('open')) closePlate();
}

async function boot() {
  try { state.lang = localStorage.getItem('cr-lang') || 'pl'; } catch { state.lang = 'pl'; }
  wire();
  try {
    await loadCatalog();
  } catch (err) {
    $('#grid').innerHTML = `<p class="empty">${esc(t('err.generic', { e: err.message }))}</p>`;
    return;
  }
  applyLang();
  renderUploadHint();
  detectBridge();
  route();
}

boot();
