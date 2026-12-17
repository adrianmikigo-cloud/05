const CATEGORY_COLORS = {
  civil: '#5698c5',
  family: '#bf779a',
  procedure: '#8b7bc8',
  business: '#bd8b39',
  criminal: '#bd5f65',
};

const PRIORITY_LABELS = {
  1: 'Priorytet 1 — kluczowe kodeksy',
  2: 'Priorytet 2 — procedury i wykonywanie kar',
  3: 'Kolejne ważne ustawy',
};

const STATUS_LABELS = {
  planned: 'Planowany',
  missing: 'Brak w bibliotece',
  added: 'Dodany',
};

const state = {
  data: null,
  query: '',
  category: 'all',
};

const el = {};

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function escapeAttribute(value = '') {
  return escapeHtml(value).replaceAll('`', '&#096;');
}

function fold(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pl');
}

function formatDate(isoDate) {
  if (!isoDate) return 'Nie wskazano';
  const [year, month, day] = String(isoDate).split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: 'long', year: 'numeric' })
    .format(new Date(year, month - 1, day, 12));
}

function getCategory(categoryId) {
  return state.data.categories.find((category) => category.id === categoryId) || {
    id: categoryId,
    name: 'Inna kategoria',
    description: '',
  };
}

function flattenStructure(structure = []) {
  return structure.flatMap((section) => [
    section.title,
    section.range,
    section.summary,
    ...(section.children || []).flatMap((child) => [child.title, child.range]),
  ]).filter(Boolean);
}

function makeSearchIndex(act) {
  const category = getCategory(act.categoryId);
  return [
    act.title,
    act.shortName,
    act.journal,
    act.description,
    category.name,
    category.description,
    ...act.tags,
    ...flattenStructure(act.structure),
    ...(act.startingArticles || []).flatMap((article) => [article.citation, article.topic]),
  ].filter(Boolean).join(' | ');
}

function getMatchLabels(act, query) {
  if (!query.trim()) return [];
  const term = fold(query.trim());
  const labels = [];
  const category = getCategory(act.categoryId);
  const has = (value) => fold(value).includes(term);

  if (has(act.title)) labels.push('tytuł aktu');
  if (has(act.shortName)) labels.push(`skrót ${act.shortName}`);
  if (has(act.journal)) labels.push(act.journal);
  if (has(category.name)) labels.push(`kategoria: ${category.name}`);
  act.tags.filter(has).forEach((tag) => labels.push(`tag: ${tag}`));
  (act.startingArticles || []).filter((article) => has(article.citation) || has(article.topic))
    .forEach((article) => labels.push(`${article.citation} — ${article.topic}`));
  flattenStructure(act.structure).filter(has).forEach((section) => labels.push(section));
  if (!labels.length && has(act.description)) labels.push('opis aktu');
  return [...new Set(labels)].slice(0, 3);
}

function filteredActs() {
  const terms = fold(state.query).trim().split(/\s+/).filter(Boolean);
  return state.data.acts.filter((act) => {
    if (state.category !== 'all' && act.categoryId !== state.category) return false;
    const haystack = fold(makeSearchIndex(act));
    return terms.every((term) => haystack.includes(term));
  });
}

function renderMetrics() {
  const pdfCount = state.data.acts.reduce((count, act) => count + act.files.length, 0);
  const latest = [...state.data.acts].sort((a, b) => String(b.legalStateDate).localeCompare(String(a.legalStateDate)))[0];
  el.metricActs.textContent = String(state.data.acts.length);
  el.metricPdfs.textContent = String(pdfCount);
  el.metricCategories.textContent = String(state.data.categories.length);
  el.metricLatest.textContent = latest ? `${latest.shortName}: ${formatDate(latest.legalStateDate)}` : 'Brak danych';
  el.dataVersion.textContent = `wersja danych ${state.data.library.dataVersion}`;
}

function renderFilters() {
  const allButton = `<button class="filter-button ${state.category === 'all' ? 'active' : ''}" type="button" data-category="all">Wszystkie</button>`;
  const categoryButtons = state.data.categories.map((category) => `
    <button class="filter-button ${state.category === category.id ? 'active' : ''}" type="button" data-category="${escapeAttribute(category.id)}">
      ${escapeHtml(category.name)}
    </button>`).join('');
  el.categoryFilters.innerHTML = allButton + categoryButtons;
}

function cardMarkup(act) {
  const category = getCategory(act.categoryId);
  const primaryFile = act.files.find((file) => file.role === 'primary') || act.files[0];
  const duplicate = act.files.find((file) => file.role === 'duplicate');
  const matches = getMatchLabels(act, state.query);
  const tags = act.tags.slice(0, 5).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('');

  return `
    <article class="act-card" style="--category-color:${CATEGORY_COLORS[act.categoryId] || '#6f9ac3'}">
      <div class="card-top">
        <span class="category-label">${escapeHtml(category.name)}</span>
        <span class="code-badge">${escapeHtml(act.shortName)}</span>
      </div>
      <h3>${escapeHtml(act.title)}</h3>
      <p class="journal">${escapeHtml(act.journal)}</p>
      <p class="card-description">${escapeHtml(act.description)}</p>
      ${matches.length ? `<div class="match-list">Pasuje do: ${matches.map(escapeHtml).join(' · ')}</div>` : ''}
      <div class="card-tags">${tags}</div>
      ${duplicate ? `<div class="duplicate-note">Zachowano również identyczną kopię PDF</div>` : ''}
      <div class="card-meta">
        <span><b>Ogłoszono</b>${formatDate(act.publicationDate)}</span>
        <span><b>Stan wskazany w PDF</b>${formatDate(act.legalStateDate)}</span>
      </div>
      <div class="card-actions">
        <button class="card-action primary" type="button" data-details="${escapeAttribute(act.id)}">Spis treści</button>
        <a class="card-action" href="./${encodeURI(primaryFile.file)}" target="_blank" rel="noopener">Otwórz PDF ↗</a>
      </div>
    </article>`;
}

function renderCatalog() {
  const acts = filteredActs();
  const hasFilters = Boolean(state.query.trim()) || state.category !== 'all';
  el.catalogGrid.innerHTML = acts.map(cardMarkup).join('');
  el.catalogGrid.hidden = acts.length === 0;
  el.emptyResults.hidden = acts.length !== 0;
  el.clearSearch.hidden = !hasFilters;

  if (!hasFilters) {
    el.resultSummary.textContent = `W katalogu: ${acts.length} unikalnych aktów prawnych.`;
  } else if (acts.length === 1) {
    el.resultSummary.textContent = 'Znaleziono 1 akt prawny.';
  } else {
    el.resultSummary.textContent = `Znaleziono ${acts.length} aktów prawnych.`;
  }
}

function missingMarkup(item) {
  const status = STATUS_LABELS[item.status] || item.status;
  return `
    <article class="missing-item">
      <div class="missing-title-row">
        <strong>${escapeHtml(item.title)}</strong>
        <span class="missing-code">${escapeHtml(item.shortName)}</span>
      </div>
      <p>${escapeHtml(item.description)}</p>
      <span class="status-chip ${escapeAttribute(item.status)}">${escapeHtml(status)}</span>
    </article>`;
}

function renderMissingActs() {
  const priorities = [1, 2, 3];
  el.missingActs.innerHTML = priorities.map((priority) => {
    const items = state.data.missingActs.filter((item) => item.priority === priority);
    return `
      <section class="missing-group">
        <h3>${PRIORITY_LABELS[priority]}</h3>
        ${items.map(missingMarkup).join('')}
      </section>`;
  }).join('');
}

function structureMarkup(section) {
  const children = (section.children || []).map((child) => `
    <div class="structure-child">
      <span>${escapeHtml(child.range || '—')}</span>
      <b>${escapeHtml(child.title)}</b>
    </div>`).join('');

  return `
    <article class="structure-node">
      <div class="node-title-row">
        <strong>${escapeHtml(section.title)}</strong>
        <span>${escapeHtml(section.range || '')}</span>
      </div>
      ${section.summary ? `<p>${escapeHtml(section.summary)}</p>` : ''}
      ${children ? `<div class="structure-children">${children}</div>` : ''}
    </article>`;
}

function openDialog(actId) {
  const act = state.data.acts.find((item) => item.id === actId);
  if (!act) return;
  const category = getCategory(act.categoryId);
  const primaryFile = act.files.find((file) => file.role === 'primary') || act.files[0];
  const duplicateFiles = act.files.filter((file) => file.role === 'duplicate');

  el.dialogCategory.textContent = category.name;
  el.dialogTitle.textContent = act.title;
  el.dialogCode.textContent = act.shortName;
  el.dialogDescription.textContent = act.description;
  el.dialogMetadata.innerHTML = [
    ['Publikacja', act.journal],
    ['Ogłoszono', formatDate(act.publicationDate)],
    ['Stan wskazany w PDF', formatDate(act.legalStateDate)],
    ['Kategoria', category.name],
    ['Plik główny', `${primaryFile.pages} stron`],
    ['Źródło', act.source],
  ].map(([term, value]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('');

  el.dialogSource.innerHTML = `
    <a href="./${encodeURI(primaryFile.file)}" target="_blank" rel="noopener">Otwórz źródłowy PDF <span aria-hidden="true">↗</span></a>
    ${duplicateFiles.map((file) => `<a href="./${encodeURI(file.file)}" target="_blank" rel="noopener">Otwórz kopię PDF <span aria-hidden="true">↗</span></a>`).join('')}
    ${duplicateFiles.length ? `<span>${escapeHtml(duplicateFiles[0].note || 'W katalogu zachowano dodatkową kopię pliku.')}</span>` : ''}`;
  el.dialogStructure.innerHTML = act.structure.map(structureMarkup).join('');
  el.dialogArticles.innerHTML = act.startingArticles.map((article) => `
    <article class="article-item">
      <b>${escapeHtml(article.citation)}</b>
      <span>${escapeHtml(article.topic)}</span>
    </article>`).join('');

  if (!el.actDialog.open) el.actDialog.showModal();
  el.dialogClose.focus();
}

function clearFilters() {
  state.query = '';
  state.category = 'all';
  el.searchInput.value = '';
  renderFilters();
  renderCatalog();
  el.searchInput.focus();
}

function bindEvents() {
  el.searchInput.addEventListener('input', (event) => {
    state.query = event.target.value;
    renderCatalog();
  });

  el.categoryFilters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.dataset.category;
    renderFilters();
    renderCatalog();
  });

  el.catalogGrid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-details]');
    if (button) openDialog(button.dataset.details);
  });

  el.clearSearch.addEventListener('click', clearFilters);
  el.dialogClose.addEventListener('click', () => el.actDialog.close());
  el.actDialog.addEventListener('click', (event) => {
    if (event.target === el.actDialog) el.actDialog.close();
  });
}

function cacheElements() {
  [
    'metricActs', 'metricPdfs', 'metricCategories', 'metricLatest', 'dataVersion',
    'searchInput', 'categoryFilters', 'resultSummary', 'clearSearch', 'catalogGrid', 'emptyResults',
    'missingActs', 'actDialog', 'dialogClose', 'dialogCategory', 'dialogTitle', 'dialogCode',
    'dialogDescription', 'dialogMetadata', 'dialogSource', 'dialogStructure', 'dialogArticles',
  ].forEach((id) => { el[id] = $(id); });
}

function showLoadError(message) {
  el.resultSummary.textContent = 'Nie udało się wczytać danych katalogu.';
  el.catalogGrid.innerHTML = `
    <div class="empty-results" style="display:block">
      <span aria-hidden="true">!</span>
      <h3>Problem z wczytaniem katalogu</h3>
      <p>${escapeHtml(message)}</p>
    </div>`;
}

async function init() {
  cacheElements();
  try {
    const response = await fetch('./data/acts.json');
    if (!response.ok) throw new Error(`Serwer zwrócił kod ${response.status}.`);
    state.data = await response.json();
    if (!Array.isArray(state.data.acts) || !Array.isArray(state.data.categories) || !Array.isArray(state.data.missingActs)) {
      throw new Error('Plik danych ma nieprawidłową strukturę.');
    }
    renderMetrics();
    renderFilters();
    renderCatalog();
    renderMissingActs();
    bindEvents();
  } catch (error) {
    showLoadError(error.message || 'Sprawdź plik data/acts.json.');
  }
}

document.addEventListener('DOMContentLoaded', init);
