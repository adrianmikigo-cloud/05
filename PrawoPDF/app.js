const DB_NAME = 'PrawoPDFLibrary';
const DB_VERSION = 1;
const DEFAULT_COLOR = '#569fe5';

const DEFAULT_COLLECTIONS = [
  { id: 'cywilne', name: 'Prawo cywilne', color: '#599ee3', isDefault: true, order: 1 },
  { id: 'rodzinne', name: 'Prawo rodzinne', color: '#d894b7', isDefault: true, order: 2 },
  { id: 'postepowania', name: 'Postępowania', color: '#a795e8', isDefault: true, order: 3 },
  { id: 'gospodarcze', name: 'Prawo gospodarcze', color: '#e0b066', isDefault: true, order: 4 },
  { id: 'karne', name: 'Prawo karne', color: '#eb7e82', isDefault: true, order: 5 },
  { id: 'do-sprawdzenia', name: 'Do sprawdzenia', color: '#85a4b9', isDefault: true, order: 6 },
];

const SEEDED_ACTS = [
  {
    id: 'seed-ksh-2024-18',
    title: 'Kodeks spółek handlowych',
    reference: 'Dz.U. 2024 poz. 18',
    published: '2024-01-05',
    legalState: '2023-12-05',
    collections: ['gospodarcze'],
    tags: ['spółki', 'przedsiębiorcy'],
    notes: 'Tekst jednolity przekazany w katalogu PrawoPDF.',
    filePath: 'D20240018.pdf',
    source: 'bundled',
    customOrder: 1,
  },
  {
    id: 'seed-kro-2026-236',
    title: 'Kodeks rodzinny i opiekuńczy',
    reference: 'Dz.U. 2026 poz. 236',
    published: '2026-02-27',
    legalState: '2026-02-19',
    collections: ['rodzinne'],
    tags: ['rodzina', 'małżeństwo', 'alimenty'],
    notes: 'Tekst jednolity przekazany w katalogu PrawoPDF.',
    filePath: 'D20260236.pdf',
    source: 'bundled',
    customOrder: 2,
  },
  {
    id: 'seed-kpc-2026-468',
    title: 'Kodeks postępowania cywilnego',
    reference: 'Dz.U. 2026 poz. 468',
    published: '2026-04-07',
    legalState: '2026-03-24',
    collections: ['postepowania'],
    tags: ['sąd', 'pozew', 'egzekucja'],
    notes: 'Tekst jednolity przekazany w katalogu PrawoPDF.',
    filePath: 'D20260468.pdf',
    source: 'bundled',
    customOrder: 3,
  },
  {
    id: 'seed-kc-2026-795',
    title: 'Kodeks cywilny',
    reference: 'Dz.U. 2026 poz. 795',
    published: '2026-06-17',
    legalState: '2026-05-19',
    collections: ['cywilne'],
    tags: ['umowy', 'własność', 'spadki'],
    notes: 'Tekst jednolity przekazany w katalogu PrawoPDF.',
    filePath: 'D20260795.pdf',
    source: 'bundled',
    customOrder: 4,
  },
  {
    id: 'seed-kc-2026-795-copy',
    title: 'Kodeks cywilny — kopia przekazanego pliku',
    reference: 'Dz.U. 2026 poz. 795',
    published: '2026-06-17',
    legalState: '2026-05-19',
    collections: ['cywilne'],
    tags: ['umowy', 'własność', 'spadki', 'duplikat'],
    notes: 'Identyczna kopia PDF zachowana jako jeden z przekazanych plików.',
    filePath: 'D2026000079501.pdf',
    source: 'bundled',
    customOrder: 5,
  },
  {
    id: 'seed-kk-2026-1342',
    title: 'Kodeks karny',
    reference: 'Dz.U. 2026 poz. 1342',
    published: '2026-10-16',
    legalState: '2026-09-27',
    collections: ['karne'],
    tags: ['przestępstwa', 'kary'],
    notes: 'Tekst jednolity przekazany w katalogu PrawoPDF.',
    filePath: 'D20261342.pdf',
    source: 'bundled',
    customOrder: 6,
  },
];

const state = {
  db: null,
  acts: [],
  collections: [],
  selectedCollection: 'all',
  search: '',
  tag: 'all',
  sort: 'custom',
  editingId: null,
  pendingCollectionIds: new Set(),
};

const el = {};
let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function uid() {
  return globalThis.crypto?.randomUUID?.() || `prawo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function validColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : DEFAULT_COLOR;
}

function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(year, month - 1, day, 12));
}

function normaliseTags(value) {
  const raw = Array.isArray(value) ? value : String(value || '').split(',');
  return [...new Set(raw.map((tag) => String(tag).trim()).filter(Boolean))].slice(0, 15);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Ta przeglądarka nie obsługuje lokalnej bazy dokumentów.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('acts')) db.createObjectStore('acts', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('collections')) db.createObjectStore('collections', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Nie udało się otworzyć lokalnej bazy.'));
  });
}

function readAll(storeName) {
  return new Promise((resolve, reject) => {
    const transaction = state.db.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

function readOne(storeName, key) {
  return new Promise((resolve, reject) => {
    const transaction = state.db.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function writeOne(storeName, value) {
  return new Promise((resolve, reject) => {
    const transaction = state.db.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).put(value);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Zapis został przerwany.'));
  });
}

function writeMany(storeName, values) {
  return new Promise((resolve, reject) => {
    const transaction = state.db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    values.forEach((value) => store.put(value));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Zapis został przerwany.'));
  });
}

function removeOne(storeName, key) {
  return new Promise((resolve, reject) => {
    const transaction = state.db.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).delete(key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Usuwanie zostało przerwane.'));
  });
}

async function seedLibrary() {
  const seeded = await readOne('settings', 'seeded');
  if (seeded?.value) return;

  const currentCollections = await readAll('collections');
  const currentActs = await readAll('acts');
  if (!currentCollections.length) await writeMany('collections', DEFAULT_COLLECTIONS);
  if (!currentActs.length) {
    const now = new Date().toISOString();
    await writeMany('acts', SEEDED_ACTS.map((act) => ({ ...act, addedAt: now, updatedAt: now })));
  }
  await writeOne('settings', { key: 'seeded', value: true });
}

async function refreshState() {
  const [acts, collections] = await Promise.all([readAll('acts'), readAll('collections')]);
  state.acts = acts.map((act) => ({ ...act, collections: Array.isArray(act.collections) ? act.collections : [], tags: normaliseTags(act.tags) }));
  state.collections = collections.sort((a, b) => (a.order || 999) - (b.order || 999) || a.name.localeCompare(b.name, 'pl'));
}

function getCollection(id) {
  return state.collections.find((collection) => collection.id === id);
}

function getCollectionName(id) {
  return getCollection(id)?.name || 'Usunięta kolekcja';
}

function countInCollection(id) {
  if (id === 'all') return state.acts.length;
  if (id === 'unassigned') return state.acts.filter((act) => !act.collections.length).length;
  return state.acts.filter((act) => act.collections.includes(id)).length;
}

function getVisibleActs() {
  const query = state.search.trim().toLocaleLowerCase('pl');
  const filtered = state.acts.filter((act) => {
    const collectionMatch = state.selectedCollection === 'all'
      || (state.selectedCollection === 'unassigned' ? !act.collections.length : act.collections.includes(state.selectedCollection));
    const tagMatch = state.tag === 'all' || act.tags.includes(state.tag);
    const searchable = [act.title, act.reference, act.notes, ...act.tags, ...act.collections.map(getCollectionName)].join(' ').toLocaleLowerCase('pl');
    return collectionMatch && tagMatch && (!query || searchable.includes(query));
  });

  return filtered.sort((a, b) => {
    if (state.sort === 'title') return a.title.localeCompare(b.title, 'pl');
    if (state.sort === 'newest') return String(b.addedAt || '').localeCompare(String(a.addedAt || '')) || b.customOrder - a.customOrder;
    if (state.sort === 'state') return String(b.legalState || '').localeCompare(String(a.legalState || '')) || a.title.localeCompare(b.title, 'pl');
    return (a.customOrder ?? Number.MAX_SAFE_INTEGER) - (b.customOrder ?? Number.MAX_SAFE_INTEGER) || a.title.localeCompare(b.title, 'pl');
  });
}

function collectionButton(id, name, color, isActive, count, allowDelete = false) {
  return `
    <div class="collection-row">
      <button class="collection-item ${isActive ? 'active' : ''}" type="button" data-collection-id="${escapeHtml(id)}">
        <span class="collection-dot" style="--dot:${validColor(color)}"></span>
        <span class="collection-name">${escapeHtml(name)}</span>
        <span class="collection-count">${count}</span>
      </button>
      ${allowDelete ? `<button class="collection-remove" type="button" aria-label="Usuń kolekcję ${escapeHtml(name)}" title="Usuń kolekcję" data-delete-collection="${escapeHtml(id)}">×</button>` : ''}
    </div>`;
}

function renderCollections() {
  const fixed = [
    collectionButton('all', 'Wszystkie akty', '#7aa9d8', state.selectedCollection === 'all', countInCollection('all')),
    collectionButton('unassigned', 'Bez kolekcji', '#73859d', state.selectedCollection === 'unassigned', countInCollection('unassigned')),
  ];
  const custom = state.collections.map((collection) => collectionButton(
    collection.id,
    collection.name,
    collection.color,
    state.selectedCollection === collection.id,
    countInCollection(collection.id),
    !collection.isDefault,
  ));
  el.collectionList.innerHTML = [...fixed, ...custom].join('');
}

function renderTagFilter() {
  const tags = [...new Set(state.acts.flatMap((act) => act.tags))].sort((a, b) => a.localeCompare(b, 'pl'));
  if (state.tag !== 'all' && !tags.includes(state.tag)) state.tag = 'all';
  el.tagFilter.innerHTML = `<option value="all">Wszystkie tagi</option>${tags.map((tag) => `<option value="${escapeHtml(tag)}" ${state.tag === tag ? 'selected' : ''}>${escapeHtml(tag)}</option>`).join('')}`;
}

function actCard(act, index, total) {
  const visibleCollections = act.collections.map(getCollection).filter(Boolean);
  const primary = visibleCollections[0];
  const color = validColor(primary?.color || DEFAULT_COLOR);
  const collectionPills = visibleCollections.map((collection) => `<span class="pill" title="Kolekcja">${escapeHtml(collection.name)}</span>`).join('');
  const tagPills = act.tags.map((tag) => `<span class="pill tag">#${escapeHtml(tag)}</span>`).join('');
  const dates = [
    act.legalState ? `Stan prawny: ${formatDate(act.legalState)}` : '',
    !act.legalState && act.published ? `Ogłoszono: ${formatDate(act.published)}` : '',
  ].filter(Boolean).join(' · ');
  const missingFile = !act.filePath && !act.fileBlob;
  const orderControls = state.sort === 'custom' ? `
    <div class="reorder-controls" aria-label="Zmień kolejność">
      <button type="button" data-action="move-up" data-id="${escapeHtml(act.id)}" aria-label="Przenieś wyżej" title="Przenieś wyżej" ${index === 0 ? 'disabled' : ''}>↑</button>
      <button type="button" data-action="move-down" data-id="${escapeHtml(act.id)}" aria-label="Przenieś niżej" title="Przenieś niżej" ${index === total - 1 ? 'disabled' : ''}>↓</button>
    </div>` : '';

  return `
    <article class="act-card" style="--card-color:${color}">
      <div class="card-content">
        <div class="card-type"><span class="tiny-dot"></span>${act.source === 'bundled' ? 'Katalog źródłowy' : 'Twój PDF'}</div>
        <h2 class="card-title">${escapeHtml(act.title || 'Bez tytułu')}</h2>
        <p class="card-reference">${escapeHtml(act.reference || 'Brak oznaczenia publikacji')}</p>
        <p class="card-date">${escapeHtml(dates || 'Data stanu prawnego nie została wpisana')}</p>
        <p class="card-note ${act.notes ? '' : 'empty'}">${escapeHtml(act.notes || '')}</p>
        <div class="pill-row">
          ${collectionPills || '<span class="pill">Bez kolekcji</span>'}
          ${tagPills}
          ${missingFile ? '<span class="pill missing">Brak dołączonego PDF</span>' : ''}
        </div>
      </div>
      <div class="card-actions">
        <button class="open-action" type="button" data-action="open" data-id="${escapeHtml(act.id)}">Otwórz PDF</button>
        <button type="button" data-action="edit" data-id="${escapeHtml(act.id)}">Edytuj</button>
        ${orderControls}
        <button class="danger-action" type="button" data-action="delete" data-id="${escapeHtml(act.id)}" aria-label="Usuń z biblioteki" title="Usuń z biblioteki">×</button>
      </div>
    </article>`;
}

function renderActs() {
  const acts = getVisibleActs();
  const active = state.selectedCollection === 'all'
    ? { name: 'Wszystkie akty', kind: 'BIBLIOTEKA' }
    : state.selectedCollection === 'unassigned'
      ? { name: 'Dokumenty bez kolekcji', kind: 'BIBLIOTEKA' }
      : { name: getCollectionName(state.selectedCollection), kind: 'KOLEKCJA' };

  el.activeCollectionKicker.textContent = active.kind;
  el.activeCollectionTitle.textContent = active.name;
  el.resultCount.textContent = acts.length === 1 ? '1 dokument' : `${acts.length} dokumentów`;
  el.reorderHint.hidden = state.sort !== 'custom' || acts.length < 2;
  el.actsGrid.innerHTML = acts.map((act, index) => actCard(act, index, acts.length)).join('');
  el.emptyState.hidden = acts.length > 0;
  el.actsGrid.hidden = acts.length === 0;

  if (!acts.length) {
    const filtered = Boolean(state.search || state.tag !== 'all' || state.selectedCollection !== 'all');
    el.emptyTitle.textContent = filtered ? 'Nie znaleziono dokumentów' : 'Brak dokumentów w bibliotece';
    el.emptyText.textContent = filtered ? 'Zmień wyszukiwanie, tag albo wybierz inną kolekcję.' : 'Dodaj pierwszy akt prawny w formacie PDF.';
  }
}

function renderSummary() {
  const customCount = state.collections.filter((collection) => !collection.isDefault).length;
  const localPdfCount = state.acts.filter((act) => act.fileBlob).length;
  el.totalActsCount.textContent = String(state.acts.length);
  el.customCollectionsCount.textContent = String(customCount);
  el.libraryStatus.textContent = localPdfCount
    ? `${localPdfCount} lokalnych PDF-ów · zapis aktywny`
    : 'Katalog źródłowy gotowy do rozbudowy';
}

function render() {
  renderCollections();
  renderTagFilter();
  renderSummary();
  renderActs();
}

function renderCollectionCheckboxes(selectedIds = state.pendingCollectionIds) {
  const selected = new Set(selectedIds || []);
  el.collectionCheckboxes.innerHTML = state.collections.map((collection) => `
    <label class="checkbox-label">
      <input type="checkbox" value="${escapeHtml(collection.id)}" ${selected.has(collection.id) ? 'checked' : ''} />
      <span>${escapeHtml(collection.name)}</span>
    </label>`).join('');
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('visible'), 3600);
}

function closeDialog(id) {
  const dialog = $(id);
  if (dialog?.open) dialog.close();
}

function openActDialog(id = null) {
  const act = id ? state.acts.find((item) => item.id === id) : null;
  state.editingId = act?.id || null;
  el.actDialogTitle.textContent = act ? 'Edytuj akt prawny' : 'Dodaj akt prawny';
  el.actForm.reset();
  el.actFile.value = '';
  el.actTitle.value = act?.title || '';
  el.actReference.value = act?.reference || '';
  el.actPublished.value = act?.published || '';
  el.actLegalState.value = act?.legalState || '';
  el.actTags.value = (act?.tags || []).join(', ');
  el.actNotes.value = act?.notes || '';
  state.pendingCollectionIds = new Set(act?.collections || []);
  renderCollectionCheckboxes();
  el.currentFileInfo.textContent = act
    ? (act.filePath ? `Obecny plik: ${act.filePath}. Wybierz nowy PDF tylko, jeśli chcesz go zastąpić.` : act.fileBlob ? `Obecny plik: ${act.fileBlob.name || 'lokalny PDF'}.` : 'Ten wpis nie ma PDF-u — wybierz plik, aby go dołączyć.')
    : 'Wybierz plik w formacie PDF. Zostanie zapisany lokalnie w tej przeglądarce.';
  el.actFormError.hidden = true;
  el.actDialog.showModal();
  setTimeout(() => el.actTitle.focus(), 40);
}

function openCollectionDialog(fromAct = false) {
  state.collectionDialogFromAct = fromAct;
  if (fromAct) {
    state.pendingCollectionIds = new Set([...el.collectionCheckboxes.querySelectorAll('input:checked')].map((input) => input.value));
  }
  el.collectionForm.reset();
  el.collectionColor.value = DEFAULT_COLOR;
  el.collectionFormError.hidden = true;
  el.collectionDialog.showModal();
  setTimeout(() => el.collectionName.focus(), 40);
}

async function saveAct(event) {
  event.preventDefault();
  const existing = state.editingId ? state.acts.find((act) => act.id === state.editingId) : null;
  const file = el.actFile.files?.[0];
  const title = el.actTitle.value.trim();
  const collections = [...el.collectionCheckboxes.querySelectorAll('input:checked')].map((input) => input.value);

  if (!title) return setActError('Wpisz tytuł aktu prawnego.');
  if (!existing && !file) return setActError('Wybierz plik PDF, który chcesz dodać do biblioteki.');
  if (file && !(file.type === 'application/pdf' || file.name.toLocaleLowerCase('pl').endsWith('.pdf'))) {
    return setActError('Możesz dodać wyłącznie plik w formacie PDF.');
  }

  const now = new Date().toISOString();
  const maxOrder = state.acts.reduce((max, act) => Math.max(max, Number(act.customOrder) || 0), 0);
  const act = {
    ...(existing || {}),
    id: existing?.id || uid(),
    title,
    reference: el.actReference.value.trim(),
    published: el.actPublished.value,
    legalState: el.actLegalState.value,
    collections,
    tags: normaliseTags(el.actTags.value),
    notes: el.actNotes.value.trim(),
    source: file ? 'local' : (existing?.source || 'local'),
    filePath: file ? undefined : existing?.filePath,
    fileBlob: file || existing?.fileBlob,
    addedAt: existing?.addedAt || now,
    updatedAt: now,
    customOrder: existing?.customOrder ?? maxOrder + 1,
  };

  try {
    await writeOne('acts', act);
    await refreshState();
    state.editingId = null;
    state.pendingCollectionIds = new Set();
    closeDialog('actDialog');
    render();
    showToast(existing ? 'Zapisano zmiany dokumentu.' : 'Dodano akt prawny do biblioteki.');
  } catch (error) {
    setActError(`Nie udało się zapisać dokumentu: ${error.message || 'błąd lokalnej bazy.'}`);
  }
}

function setActError(message) {
  el.actFormError.textContent = message;
  el.actFormError.hidden = false;
}

async function saveCollection(event) {
  event.preventDefault();
  const name = el.collectionName.value.trim();
  const normalisedName = name.toLocaleLowerCase('pl');
  if (!name) return setCollectionError('Wpisz nazwę kolekcji.');
  if (state.collections.some((collection) => collection.name.toLocaleLowerCase('pl') === normalisedName)) {
    return setCollectionError('Kolekcja o takiej nazwie już istnieje.');
  }

  const collection = {
    id: uid(),
    name,
    color: validColor(el.collectionColor.value),
    isDefault: false,
    order: Math.max(0, ...state.collections.map((item) => Number(item.order) || 0)) + 1,
    createdAt: new Date().toISOString(),
  };

  try {
    await writeOne('collections', collection);
    await refreshState();
    if (state.collectionDialogFromAct) {
      state.pendingCollectionIds.add(collection.id);
      renderCollectionCheckboxes();
    } else {
      state.selectedCollection = collection.id;
    }
    closeDialog('collectionDialog');
    render();
    showToast(`Utworzono kolekcję „${name}”.`);
  } catch (error) {
    setCollectionError(`Nie udało się utworzyć kolekcji: ${error.message || 'błąd lokalnej bazy.'}`);
  }
}

function setCollectionError(message) {
  el.collectionFormError.textContent = message;
  el.collectionFormError.hidden = false;
}

function openPdf(id) {
  const act = state.acts.find((item) => item.id === id);
  if (!act) return;
  if (act.filePath) {
    window.open(new URL(act.filePath, window.location.href).href, '_blank', 'noopener');
    return;
  }
  if (act.fileBlob) {
    const url = URL.createObjectURL(act.fileBlob);
    window.open(url, '_blank', 'noopener');
    window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
    return;
  }
  showToast('Ten wpis nie ma dołączonego pliku PDF. Wybierz „Edytuj”, aby go dodać.');
}

async function deleteAct(id) {
  const act = state.acts.find((item) => item.id === id);
  if (!act) return;
  if (!window.confirm(`Usunąć z biblioteki dokument „${act.title}”? Plik źródłowy w folderze projektu nie zostanie skasowany.`)) return;
  try {
    await removeOne('acts', id);
    await refreshState();
    render();
    showToast('Dokument został usunięty z widoku biblioteki.');
  } catch (error) {
    showToast(`Nie udało się usunąć dokumentu: ${error.message || 'błąd bazy.'}`);
  }
}

async function deleteCollection(id) {
  const collection = getCollection(id);
  if (!collection || collection.isDefault) return;
  const affected = state.acts.filter((act) => act.collections.includes(id));
  if (!window.confirm(`Usunąć kolekcję „${collection.name}”? ${affected.length ? `Zostanie usunięta z przypisania ${affected.length} dokumentów.` : ''}`)) return;

  try {
    const updatedActs = affected.map((act) => ({ ...act, collections: act.collections.filter((collectionId) => collectionId !== id), updatedAt: new Date().toISOString() }));
    if (updatedActs.length) await writeMany('acts', updatedActs);
    await removeOne('collections', id);
    if (state.selectedCollection === id) state.selectedCollection = 'all';
    await refreshState();
    render();
    showToast('Kolekcja została usunięta.');
  } catch (error) {
    showToast(`Nie udało się usunąć kolekcji: ${error.message || 'błąd bazy.'}`);
  }
}

async function moveAct(id, direction) {
  const acts = getVisibleActs();
  const currentIndex = acts.findIndex((act) => act.id === id);
  const nextIndex = currentIndex + direction;
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= acts.length) return;

  const current = acts[currentIndex];
  const other = acts[nextIndex];
  const currentOrder = current.customOrder;
  current.customOrder = other.customOrder;
  other.customOrder = currentOrder;
  current.updatedAt = new Date().toISOString();
  other.updatedAt = current.updatedAt;

  try {
    await writeMany('acts', [current, other]);
    await refreshState();
    render();
  } catch (error) {
    showToast(`Nie udało się zmienić kolejności: ${error.message || 'błąd bazy.'}`);
  }
}

function downloadJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportLibrary() {
  const acts = state.acts.map(({ fileBlob, ...act }) => ({
    ...act,
    // Lokalnych plików PDF nie ma w eksporcie. Po imporcie dołącz je ponownie przez „Edytuj”.
    requiresFile: !act.filePath && Boolean(fileBlob),
  }));
  downloadJson(`prawo-pdf-uklad-${new Date().toISOString().slice(0, 10)}.json`, {
    version: 1,
    exportedAt: new Date().toISOString(),
    note: 'Eksport obejmuje kolekcje i metadane. Dodane lokalnie pliki PDF nie są zawarte w pliku JSON.',
    collections: state.collections,
    acts,
  });
  showToast('Wyeksportowano układ biblioteki. PDF-y lokalne nie są częścią pliku JSON.');
}

function safeImportedAct(input, existingIds, fallbackOrder) {
  const filePath = typeof input.filePath === 'string' && /^[A-Za-z0-9_.-]+\.pdf$/i.test(input.filePath) ? input.filePath : undefined;
  let id = typeof input.id === 'string' ? input.id : uid();
  if (existingIds.has(id)) id = uid();
  existingIds.add(id);
  return {
    id,
    title: String(input.title || 'Bez tytułu').slice(0, 180),
    reference: String(input.reference || '').slice(0, 120),
    published: /^\d{4}-\d{2}-\d{2}$/.test(input.published || '') ? input.published : '',
    legalState: /^\d{4}-\d{2}-\d{2}$/.test(input.legalState || '') ? input.legalState : '',
    collections: Array.isArray(input.collections) ? input.collections.filter((id) => typeof id === 'string') : [],
    tags: normaliseTags(input.tags),
    notes: String(input.notes || '').slice(0, 2000),
    source: filePath ? 'bundled' : 'local',
    filePath,
    fileBlob: undefined,
    customOrder: Number(input.customOrder) || fallbackOrder,
    addedAt: typeof input.addedAt === 'string' ? input.addedAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

async function importLibrary(file) {
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!imported || !Array.isArray(imported.collections) || !Array.isArray(imported.acts)) {
      throw new Error('Plik nie zawiera rozpoznawalnego eksportu PrawoPDF.');
    }

    const existingCollectionIds = new Set(state.collections.map((collection) => collection.id));
    const incomingCollections = imported.collections
      .filter((collection) => collection && typeof collection.name === 'string')
      .map((collection, index) => ({
        id: typeof collection.id === 'string' && !existingCollectionIds.has(collection.id) ? collection.id : uid(),
        name: collection.name.slice(0, 60),
        color: validColor(collection.color),
        isDefault: Boolean(collection.isDefault),
        order: Number(collection.order) || state.collections.length + index + 1,
        createdAt: collection.createdAt || new Date().toISOString(),
      }))
      .filter((collection) => {
        if (state.collections.some((existing) => existing.name.toLocaleLowerCase('pl') === collection.name.toLocaleLowerCase('pl'))) return false;
        existingCollectionIds.add(collection.id);
        return true;
      });

    const existingActIds = new Set(state.acts.map((act) => act.id));
    const incomingActs = imported.acts.map((act, index) => safeImportedAct(act || {}, existingActIds, state.acts.length + index + 1));
    if (!incomingCollections.length && !incomingActs.length) throw new Error('Nie znaleziono nowych pozycji do importu.');

    if (incomingCollections.length) await writeMany('collections', incomingCollections);
    if (incomingActs.length) await writeMany('acts', incomingActs);
    await refreshState();
    render();
    showToast(`Zaimportowano: ${incomingActs.length} dokumentów i ${incomingCollections.length} kolekcji. Lokalne PDF-y dołącz ponownie w edycji.`);
  } catch (error) {
    showToast(`Import nie powiódł się: ${error.message || 'nieznany błąd.'}`);
  } finally {
    el.importInput.value = '';
  }
}

function bindEvents() {
  el.addActButton.addEventListener('click', () => openActDialog());
  el.addActButtonTop.addEventListener('click', () => openActDialog());
  el.emptyAddButton.addEventListener('click', () => openActDialog());
  el.addCollectionButton.addEventListener('click', () => openCollectionDialog());
  el.addCollectionFromForm.addEventListener('click', () => openCollectionDialog(true));
  el.helpButton.addEventListener('click', () => el.helpDialog.showModal());
  el.exportButton.addEventListener('click', exportLibrary);
  el.importInput.addEventListener('change', (event) => importLibrary(event.target.files?.[0]));

  el.searchInput.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderActs();
  });
  el.tagFilter.addEventListener('change', (event) => {
    state.tag = event.target.value;
    renderActs();
  });
  el.sortSelect.addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderActs();
  });

  el.collectionList.addEventListener('click', (event) => {
    const deleteButton = event.target.closest('[data-delete-collection]');
    if (deleteButton) return deleteCollection(deleteButton.dataset.deleteCollection);
    const button = event.target.closest('[data-collection-id]');
    if (!button) return;
    state.selectedCollection = button.dataset.collectionId;
    render();
  });

  el.actsGrid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const { action, id } = button.dataset;
    if (action === 'open') openPdf(id);
    if (action === 'edit') openActDialog(id);
    if (action === 'delete') deleteAct(id);
    if (action === 'move-up') moveAct(id, -1);
    if (action === 'move-down') moveAct(id, 1);
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-close-dialog]');
    if (button) closeDialog(button.dataset.closeDialog);
  });

  el.actFile.addEventListener('change', () => {
    const file = el.actFile.files?.[0];
    if (!file) return;
    if (!el.actTitle.value.trim()) {
      el.actTitle.value = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
    }
    el.currentFileInfo.textContent = `Wybrano: ${file.name} (${Math.max(1, Math.round(file.size / 1024)).toLocaleString('pl-PL')} KB).`;
    el.actFormError.hidden = true;
  });

  el.actForm.addEventListener('submit', saveAct);
  el.collectionForm.addEventListener('submit', saveCollection);

  el.actDialog.addEventListener('close', () => {
    state.editingId = null;
    state.pendingCollectionIds = new Set();
    el.actFormError.hidden = true;
  });
  el.collectionDialog.addEventListener('close', () => {
    state.collectionDialogFromAct = false;
    el.collectionFormError.hidden = true;
  });
}

function cacheElements() {
  [
    'collectionList', 'addActButton', 'addActButtonTop', 'emptyAddButton', 'addCollectionButton', 'addCollectionFromForm',
    'activeCollectionKicker', 'activeCollectionTitle', 'totalActsCount', 'customCollectionsCount', 'libraryStatus',
    'searchInput', 'tagFilter', 'sortSelect', 'resultCount', 'reorderHint', 'actsGrid', 'emptyState', 'emptyTitle', 'emptyText',
    'actDialog', 'actForm', 'actDialogTitle', 'actFile', 'actTitle', 'actReference', 'actPublished', 'actLegalState', 'actTags',
    'actNotes', 'currentFileInfo', 'collectionCheckboxes', 'actFormError', 'collectionDialog', 'collectionForm', 'collectionName',
    'collectionColor', 'collectionFormError', 'helpDialog', 'helpButton', 'toast', 'exportButton', 'importInput',
  ].forEach((id) => { el[id] = $(id); });
}

async function init() {
  cacheElements();
  try {
    state.db = await openDatabase();
    await seedLibrary();
    await refreshState();
    bindEvents();
    render();
  } catch (error) {
    document.querySelector('.workspace').innerHTML = `
      <section class="empty-state">
        <div class="empty-icon">!</div>
        <h2>Nie udało się uruchomić biblioteki</h2>
        <p>${escapeHtml(error.message || 'Sprawdź ustawienia pamięci przeglądarki i spróbuj ponownie.')}</p>
      </section>`;
  }
}

document.addEventListener('DOMContentLoaded', init);
