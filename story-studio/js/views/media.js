/* ==========================================================================
   STORY STUDIO — Multimedia library
   GRAPHICS / VIDEO / AUDIO with subcategories, metadata, search, filters,
   sort, preview (lightbox + player), favourites, usage tracing in both
   directions (asset → scenes/characters, scene → assets) and own uploads.
   ========================================================================== */
import { $, $$, esc, html, icon, debounce, fmtRelative, fmtBytes, fmtDate, uid, matches, plural, copyText, download, posterFor } from '../core/utils.js';
import { current, touch, logActivity, usageBytes } from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, readForm, previewMedia, openInspector, pickFiles, readFileAsDataURL,
} from '../core/ui.js';
import { go } from '../core/nav.js';
import { play } from '../core/audio.js';
import { waveformHTML } from '../core/audio.js';
import { exportCSV, safeName, mediaListRows } from '../export/exporters.js';
import { download as downloadFile } from '../core/utils.js';

const KIND_META = {
  image: { label: 'Grafiki', icon: 'image', color: 'gra' },
  video: { label: 'Wideo', icon: 'film', color: 'vid' },
  audio: { label: 'Audio', icon: 'audio', color: 'aud' },
};

const SUBCATS = {
  image: ['kadr', 'keyframe', 'koncept', 'portret', 'lokacja', 'rekwizyt', 'plakat', 'referencja', 'storyboard', 'tekstura'],
  video: ['animacja', 'wideo sceny', 'teaser', 'makieta', 'materiał z planu'],
  audio: ['dialog', 'głos', 'narracja', 'muzyka', 'sfx', 'ambient'],
};

let filters = { q: '', kind: 'all', sub: 'all', scene: 'all', character: 'all', status: 'all', sort: 'recent', favOnly: false };
let viewMode = 'grid';
let selection = new Set();
let activeScene = null;

export function render(root, ctx) {
  const proj = current();
  if (ctx.route.query?.scene) filters.scene = ctx.route.query.scene;
  if (ctx.route.query?.character) filters.character = ctx.route.query.character;
  if (ctx.route.param) return renderDetail(root, ctx, proj, ctx.route.param);

  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">BIBLIOTEKA PROJEKTU</span><span class="badge">${proj.assets.length} materiałów</span><span class="badge">${fmtBytes(usageBytes())} w pamięci</span></div>
          <h1>Multimedia</h1>
          <p class="pagehead__sub">Grafiki, wideo i audio z metadanymi, powiązaniami ze scenami i postaciami oraz pełnym śledzeniem użycia.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-m="export">${icon('download')}<span>Eksport</span></button>
          <button class="btn btn--ghost" type="button" data-m="import-url">${icon('link')}<span>Dodaj z adresu</span></button>
          <button class="btn btn--primary" type="button" data-m="upload">${icon('upload')}<span>Wgraj pliki</span></button>
        </div>
      </div>

      <div class="medialayout">
        <aside class="medialayout__side">
          <button class="sideitem ${filters.kind === 'all' ? 'is-active' : ''}" type="button" data-kind="all">${icon('library')}<span>Wszystko</span><span class="n">${proj.assets.length}</span></button>
          ${Object.entries(KIND_META).map(([k, m]) => `<button class="sideitem ${filters.kind === k ? 'is-active' : ''}" type="button" data-kind="${k}">${icon(m.icon)}<span>${m.label}</span><span class="n">${proj.assets.filter((a) => a.kind === k).length}</span></button>`).join('')}
          <div class="sideitem__group">${icon('folder')} Podkategorie</div>
          <div data-subs></div>
          <div class="sideitem__group">${icon('scenes')} Sceny</div>
          <div class="sideitem__list">
            <button class="sideitem sideitem--sm ${filters.scene === 'all' ? 'is-active' : ''}" type="button" data-scene="all"><span>Wszystkie sceny</span></button>
            ${proj.scenes.sort((a, b) => a.number - b.number).map((s) => `<button class="sideitem sideitem--sm ${filters.scene === s.id ? 'is-active' : ''}" type="button" data-scene="${s.id}"><span class="mono">${s.number}</span><span>${esc(s.title)}</span><span class="n">${proj.assets.filter((a) => (a.sceneIds || []).includes(s.id)).length}</span></button>`).join('')}
          </div>
        </aside>

        <div class="medialayout__main">
          <div class="filterbar">
            <div class="searchbox" style="flex:1 1 220px;max-width:300px">${icon('search')}<input type="search" data-m="q" placeholder="Szukaj nazw, tagów…" value="${esc(filters.q)}" aria-label="Szukaj materiałów" /></div>
            <select class="select input--sm" data-m="character" aria-label="Postać"><option value="all">Wszystkie postacie</option>${proj.characters.map((c) => `<option value="${c.id}" ${filters.character === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
            <select class="select input--sm" data-m="status" aria-label="Status użycia">
              <option value="all">Każdy status</option>
              <option value="used" ${filters.status === 'used' ? 'selected' : ''}>Użyte</option>
              <option value="unused" ${filters.status === 'unused' ? 'selected' : ''}>Nieprzypisane</option>
            </select>
            <select class="select input--sm" data-m="sort" aria-label="Sortuj">
              <option value="recent" ${filters.sort === 'recent' ? 'selected' : ''}>Najnowsze</option>
              <option value="name" ${filters.sort === 'name' ? 'selected' : ''}>Nazwa</option>
              <option value="kind" ${filters.sort === 'kind' ? 'selected' : ''}>Typ</option>
              <option value="usage" ${filters.sort === 'usage' ? 'selected' : ''}>Użycie</option>
            </select>
            <button class="btn btn--sm btn--ghost" type="button" data-m="fav" aria-pressed="${filters.favOnly}" title="Tylko ulubione">${icon('heart')}</button>
            <div class="subbar__spacer"></div>
            <div class="seg">
              <button type="button" data-view="grid" aria-pressed="${viewMode === 'grid'}">${icon('grid')}</button>
              <button type="button" data-view="rows" aria-pressed="${viewMode === 'rows'}">${icon('list')}</button>
            </div>
          </div>
          <div data-m="chips"></div>
          <div data-m="list"></div>
        </div>
      </div>
    </div>
  `;

  const listHost = $('[data-m="list"]', root);
  const chipsHost = $('[data-m="chips"]', root);
  const subsHost = $('[data-subs]', root);

  function renderSubs() {
    const kinds = filters.kind === 'all' ? ['image', 'video', 'audio'] : [filters.kind];
    const subs = new Set();
    for (const a of proj.assets) {
      if (kinds.includes(a.kind) && a.sub) subs.add(a.sub);
    }
    subsHost.innerHTML = `<button class="sideitem sideitem--sm ${filters.sub === 'all' ? 'is-active' : ''}" type="button" data-sub="all"><span>Wszystkie</span></button>` +
      Array.from(subs).sort().map((s) => `<button class="sideitem sideitem--sm ${filters.sub === s ? 'is-active' : ''}" type="button" data-sub="${esc(s)}"><span>${esc(s)}</span></button>`).join('');
    $$('[data-sub]', subsHost).forEach((b) => b.addEventListener('click', () => { filters.sub = b.dataset.sub; renderAll(); }));
  }

  function filtered() {
    let list = [...proj.assets];
    if (filters.kind !== 'all') list = list.filter((a) => a.kind === filters.kind);
    if (filters.sub !== 'all') list = list.filter((a) => a.sub === filters.sub);
    if (filters.scene !== 'all') list = list.filter((a) => (a.sceneIds || []).includes(filters.scene));
    if (filters.character !== 'all') list = list.filter((a) => (a.characterIds || []).includes(filters.character));
    if (filters.status === 'used') list = list.filter((a) => (a.sceneIds || []).length || (a.characterIds || []).length);
    if (filters.status === 'unused') list = list.filter((a) => !(a.sceneIds || []).length && !(a.characterIds || []).length);
    if (filters.favOnly) list = list.filter((a) => a.fav);
    if (filters.q) list = list.filter((a) => matches([a.name, a.desc, a.sub, (a.tags || []).join(' ')].join(' '), filters.q));
    if (filters.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    else if (filters.sort === 'kind') list.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
    else if (filters.sort === 'usage') list.sort((a, b) => ((b.sceneIds || []).length + (b.characterIds || []).length) - ((a.sceneIds || []).length + (a.characterIds || []).length));
    else list.sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));
    return list;
  }

  function renderChips() {
    const active = [];
    if (filters.kind !== 'all') active.push(['kind', KIND_META[filters.kind].label]);
    if (filters.sub !== 'all') active.push(['sub', filters.sub]);
    if (filters.scene !== 'all') active.push(['scene', `Scena: ${proj.scenes.find((s) => s.id === filters.scene)?.title || ''}`]);
    if (filters.character !== 'all') active.push(['character', `Postać: ${proj.characters.find((c) => c.id === filters.character)?.name || ''}`]);
    if (filters.status !== 'all') active.push(['status', filters.status === 'used' ? 'Użyte' : 'Nieprzypisane']);
    if (filters.favOnly) active.push(['fav', 'Ulubione']);
    if (filters.q) active.push(['q', `„${filters.q}”`]);
    chipsHost.innerHTML = active.length ? active.map(([k, label]) => `<button class="chip chip--clear" type="button" data-clearf="${k}">${esc(label)} ${icon('x')}</button>`).join('')
      + `<button class="chip chip--ghost" type="button" data-clearf="all">Wyczyść filtry</button>` : '';
    $$('[data-clearf]', chipsHost).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.clearf;
      if (k === 'all') filters = { q: '', kind: 'all', sub: 'all', scene: 'all', character: 'all', status: 'all', sort: filters.sort, favOnly: false };
      else filters[k] = k === 'fav' ? false : k === 'q' ? '' : 'all';
      renderAll();
      if (k === 'all' || k === 'kind') {
        $('[data-m="q"]', root).value = '';
      }
    }));
  }

  function renderAll() {
    renderSubs();
    renderChips();
    const list = filtered();
    if (!list.length) {
      listHost.innerHTML = `<div class="empty"><div class="empty__icon">${icon('image')}</div><h3>Brak materiałów</h3><p>Zmień filtry lub wgraj nowe pliki.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-m="upload">${icon('upload')} Wgraj plik</button></div></div>`;
      $('[data-m="upload"]', listHost)?.addEventListener('click', uploadFlow);
      return;
    }
    listHost.innerHTML = viewMode === 'grid' ? gridHTML(list) : rowsHTML(list);
    wireList(list);
  }

  function gridHTML(list) {
    const groups = filters.kind === 'all' && filters.sub === 'all'
      ? Object.keys(KIND_META).map((k) => ({ kind: k, items: list.filter((a) => a.kind === k) })).filter((g) => g.items.length)
      : [{ kind: filters.kind === 'all' ? 'mixed' : filters.kind, items: list }];
    return groups.map((g) => html`
      <div class="mediagroup">
        <div class="mediagroup__head">${g.kind !== 'mixed' ? html`${icon(KIND_META[g.kind].icon)} <h3>${KIND_META[g.kind].label}</h3><span class="badge">${g.items.length}</span>` : `<h3>Materiały</h3><span class="badge">${g.items.length}</span>`}</div>
        <div class="media-grid">${g.items.map((a) => cardHTML(a)).join('')}</div>
      </div>
    `).join('');
  }

  function cardHTML(a) {
    const scenesUsed = (a.sceneIds || []).map((id) => proj.scenes.find((s) => s.id === id)).filter(Boolean);
    const charsUsed = (a.characterIds || []).map((id) => proj.characters.find((c) => c.id === id)).filter(Boolean);
    const used = scenesUsed.length || charsUsed.length;
    let thumb = '';
    if (a.kind === 'image' && a.src) thumb = html`<img src="${a.src}" alt="${esc(a.name)}" loading="lazy">`;
    else if (a.kind === 'video') {
      const poster = posterFor(a);
      thumb = html`<div class="mediacard__video">${poster ? html`<img src="${poster}" alt="" loading="lazy" onerror="this.remove()">` : icon('film')}${icon('play')}</div>`;
    } else thumb = html`<div class="mediacard__audio">${icon('audio')}<div class="mediacard__wave">${waveformHTML(a.peaks, { count: 32 })}</div></div>`;
    return html`
      <article class="mediacard ${selection.has(a.id) ? 'is-selected' : ''}" data-asset="${a.id}" tabindex="0">
        <div class="mediacard__thumb">
          ${thumb}
          <span class="mediacard__cat mediacard__cat--${a.kind}">${a.sub || KIND_META[a.kind].label}</span>
          ${a.fav ? html`<span class="mediacard__fav">${icon('heart-filled')}</span>` : ''}
          <button class="mediacard__menu" type="button" data-menu="${a.id}" aria-label="Więcej">${icon('more')}</button>
          ${a.kind === 'audio' ? html`<button class="mediacard__play" type="button" data-playasset="${a.id}" aria-label="Odtwórz">${icon('play')}</button>` : ''}
        </div>
        <div class="mediacard__body">
          <strong class="mediacard__name">${esc(a.name)}</strong>
          <span class="mediacard__meta">${a.kind === 'image' ? (a.w && a.h ? `${a.w}×${a.h}` : 'OBRAZ') : a.kind === 'video' ? `${a.duration ? fmtClockShort(a.duration) : 'WIDEO'}` : `${a.duration ? fmtClockShort(a.duration) : 'AUDIO'}`} · ${fmtRelative(a.addedAt)}</span>
          ${used ? html`<span class="mediacard__used">${icon('link')} ${scenesUsed.length ? `scena ${scenesUsed.map((s) => s.number).slice(0, 3).join(', ')}` : ''}${scenesUsed.length && charsUsed.length ? ' · ' : ''}${charsUsed.slice(0, 2).map((c) => c.name).join(', ')}</span>` : html`<span class="mediacard__used muted">${icon('link')} nieprzypisany</span>`}
        </div>
      </article>`;
  }

  function rowsHTML(list) {
    return html`<div class="stable"><div class="stable__scroll"><table class="stable__table">
      <thead><tr><th></th><th>Nazwa</th><th>Typ</th><th>Scena</th><th>Postać</th><th>Tagi</th><th>Dodano</th><th></th></tr></thead>
      <tbody>${list.map((a) => html`<tr data-asset="${a.id}">
        <td>${a.kind === 'image' ? html`<img class="thumb" src="${a.src}" alt="" loading="lazy">` : html`<span class="avatar avatar--square">${icon(KIND_META[a.kind].icon)}</span>`}</td>
        <td><strong>${esc(a.name)}</strong></td>
        <td>${KIND_META[a.kind].label}${a.sub ? ` · ${esc(a.sub)}` : ''}</td>
        <td>${(a.sceneIds || []).map((id) => proj.scenes.find((s) => s.id === id)).filter(Boolean).map((s) => `#${s.number} ${esc(s.title).slice(0, 20)}`).join(', ') || '—'}</td>
        <td>${(a.characterIds || []).map((id) => proj.characters.find((c) => c.id === id)).filter(Boolean).map((c) => esc(c.name)).join(', ') || '—'}</td>
        <td>${(a.tags || []).slice(0, 3).map((t) => `<span class="chip chip--xs">${esc(t)}</span>`).join(' ')}</td>
        <td class="tabnum">${fmtDate(a.addedAt)}</td>
        <td><button class="iconbtn iconbtn--sm" type="button" data-menu="${a.id}" aria-label="Więcej">${icon('more')}</button></td>
      </tr>`).join('')}</tbody></table></div></div>`;
  }

  function fmtClockShort(s) {
    if (!s) return '—';
    const m = Math.floor(s / 60);
    return m ? `${m}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${Math.round(s)}s`;
  }

  function wireList(list) {
    $$('[data-asset]', listHost).forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu],[data-playasset]')) return;
      go('media', el.dataset.asset);
    }));
    $$('[data-menu]', listHost).forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      assetMenu(el.dataset.menu, el);
    }));
    $$('[data-playasset]', listHost).forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      const a = proj.assets.find((x) => x.id === el.dataset.playasset);
      if (a) play({ id: a.id, src: a.src, title: a.name, subtitle: a.sub, peaks: a.peaks });
    }));
    $$('[data-asset]', listHost).forEach((el) => el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      assetMenu(el.dataset.asset, el);
    }));
  }

  function assetMenu(id, anchor) {
    const a = proj.assets.find((x) => x.id === id);
    if (!a) return;
    contextMenu([
      { label: 'Otwórz szczegóły', icon: 'arrow-up-right', onClick: () => go('media', a.id) },
      { label: a.kind === 'audio' ? 'Odtwórz' : 'Podejrzyj', icon: 'eye', onClick: () => openPreview(a) },
      null,
      { label: a.fav ? 'Usuń z ulubionych' : 'Dodaj do ulubionych', icon: 'heart', onClick: () => { a.fav = !a.fav; touch('media'); renderAll(); } },
      { label: 'Przypisz do sceny…', icon: 'scenes', onClick: () => assignScene(a) },
      { label: 'Przypisz do postaci…', icon: 'users', onClick: () => assignCharacter(a) },
      { label: 'Zmień kategorię…', icon: 'folder', onClick: () => editAsset(a) },
      { label: 'Kopiuj adres pliku', icon: 'copy', onClick: async () => { await copyText(a.src); toast('Adres pliku skopiowany.', { kind: 'ok' }); } },
      null,
      { label: 'Usuń z biblioteki', icon: 'trash', danger: true, onClick: () => deleteAsset(a) },
    ], { anchor, align: 'end' });
  }

  async function deleteAsset(a) {
    const used = (a.sceneIds || []).length + (a.characterIds || []).length;
    const ok = await confirmDialog({
      title: 'Usunąć materiał?',
      message: used ? `„${a.name}” jest używany w ${used} powiązaniach. Usunięcie odetnie te powiązania.` : `„${a.name}” zostanie usunięty z biblioteki.`,
      confirmLabel: 'Usuń',
      danger: true,
    });
    if (!ok) return;
    proj.assets = proj.assets.filter((x) => x.id !== a.id);
    proj.scenes.forEach((s) => { s.assetIds = (s.assetIds || []).filter((x) => x !== a.id); });
    proj.shots.forEach((s) => { if (s.imageAssetId === a.id) { s.imageAssetId = null; } });
    touch('media');
    renderAll();
    toast('Materiał usunięty z biblioteki.', { kind: 'ok' });
  }

  function assignScene(a) {
    const body = document.createElement('div');
    const sel = new Set(a.sceneIds || []);
    body.innerHTML = `<div class="chipselect">${proj.scenes.map((s) => `<button class="chip" type="button" data-s="${s.id}" aria-pressed="${sel.has(s.id)}">#${s.number} ${esc(s.title)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-s]').forEach((chip) => chip.addEventListener('click', () => {
      const id = chip.dataset.s;
      if (sel.has(id)) sel.delete(id); else sel.add(id);
      chip.setAttribute('aria-pressed', String(sel.has(id)));
    }));
    const m = openModal({
      title: 'Przypisz materiał do scen',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => { a.sceneIds = Array.from(sel); touch('media'); h.close(); renderAll(); toast('Powiązania zaktualizowane.', { kind: 'ok' }); } },
      ],
    });
  }

  function assignCharacter(a) {
    const body = document.createElement('div');
    const sel = new Set(a.characterIds || []);
    body.innerHTML = `<div class="chipselect">${proj.characters.map((c) => `<button class="chip" type="button" data-c-id="${c.id}" aria-pressed="${sel.has(c.id)}">${esc(c.name)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-c-id]').forEach((chip) => chip.addEventListener('click', () => {
      const id = chip.dataset.cId;
      if (sel.has(id)) sel.delete(id); else sel.add(id);
      chip.setAttribute('aria-pressed', String(sel.has(id)));
    }));
    const m = openModal({
      title: 'Przypisz do postaci',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => { a.characterIds = Array.from(sel); touch('media'); h.close(); renderAll(); } },
      ],
    });
  }

  function openPreview(a) {
    if (a.kind === 'audio') {
      play({ id: a.id, src: a.src, title: a.name, subtitle: a.sub, peaks: a.peaks });
      return;
    }
    previewMedia({ src: a.src, kind: a.kind === 'video' ? 'video' : 'image', title: a.name, caption: a.desc });
  }

  /* ------------------------------------------------------------- uploads --- */
  function uploadFlow() {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="uploadzone" data-drop tabindex="0" role="button">
        ${icon('upload')}
        <strong>Przeciągnij pliki tutaj</strong>
        <span>lub kliknij, aby wybrać — obrazy, wideo (MP4/WebM) i audio (MP3/WAV/OGG)</span>
        <input type="file" multiple accept="image/*,video/*,audio/*" data-input hidden />
      </div>
      <div class="fieldgrid mt">
        <div class="field"><label class="flabel">Kategoria</label>
          <select class="select" name="kind" data-kindsel>
            <option value="auto">Automatycznie według typu pliku</option>
            <option value="image">Grafiki</option>
            <option value="video">Wideo</option>
            <option value="audio">Audio</option>
          </select>
        </div>
        <div class="field"><label class="flabel">Podkategoria</label>
          <select class="select" name="sub" data-subsel>${SUBCATS.image.map((s) => `<option>${s}</option>`).join('')}</select>
        </div>
        <div class="field span2"><label class="flabel">Scena (opcjonalnie)</label>
          <select class="select" name="sceneId"><option value="">— nie przypisuj —</option>${proj.scenes.map((s) => `<option value="${s.id}">#${s.number} ${esc(s.title)}</option>`).join('')}</select>
        </div>
        <div class="field span2"><label class="flabel">Postacie (opcjonalnie)</label>
          <div class="chipselect" data-chars>${proj.characters.map((c) => `<button class="chip" type="button" data-char="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}</div>
        </div>
      </div>
      <p class="tiny faint mt-sm">Pliki są zapisywane lokalnie w przeglądarce (localStorage, limit 4 MB na plik). Nie są wysyłane na żaden serwer.</p>
      <div data-filepreview class="mt"></div>
    `;
    const chosen = [];
    const drop = $('[data-drop]', body);
    const input = $('[data-input]', body);
    const kindSel = $('[data-kindsel]', body);
    const subSel = $('[data-subsel]', body);
    kindSel.addEventListener('change', () => {
      const kinds = kindSel.value === 'auto' ? ['kadr', 'keyframe'] : SUBCATS[kindSel.value] || SUBCATS.image;
      subSel.innerHTML = kinds.map((s) => `<option>${s}</option>`).join('');
    });
    const selectedChars = new Set();
    $$('[data-char]', body).forEach((chip) => chip.addEventListener('click', () => {
      const id = chip.dataset.char;
      if (selectedChars.has(id)) selectedChars.delete(id); else selectedChars.add(id);
      chip.setAttribute('aria-pressed', String(selectedChars.has(id)));
    }));
    function addFiles(files) {
      for (const f of files) {
        if (f.size > 4 * 1024 * 1024) { toast(`„${f.name}” przekracza 4 MB — pominięto.`, { kind: 'error', timeout: 4000 }); continue; }
        chosen.push(f);
      }
      renderPreviews();
    }
    function renderPreviews() {
      const host = $('[data-filepreview]', body);
      host.innerHTML = chosen.length ? `<div class="rows">${chosen.map((f, i) => `<div class="rowitem">
        <span class="rowitem__main"><strong>${esc(f.name)}</strong><span>${fmtBytes(f.size)} · ${esc(f.type || 'nieznany')}</span></span>
        <span class="rowitem__side"><button class="iconbtn iconbtn--sm" type="button" data-removef="${i}">${icon('x')}</button></span>
      </div>`).join('')}</div>` : '';
      $$('[data-removef]', host).forEach((b) => b.addEventListener('click', () => { chosen.splice(Number(b.dataset.removef), 1); renderPreviews(); }));
    }
    drop.addEventListener('click', () => input.click());
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('is-over'); addFiles(Array.from(e.dataTransfer.files)); });
    input.addEventListener('change', () => addFiles(Array.from(input.files)));
    const m = openModal({
      title: 'Wgraj pliki do biblioteki',
      subtitle: 'Pliki trafią do projektu jako lokalne zasoby.',
      body,
      size: 'lg',
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Wgraj do biblioteki', variant: 'primary', icon: 'upload', onClick: async (h) => {
          if (!chosen.length) { toast('Wybierz co najmniej jeden plik.', { kind: 'error' }); return; }
          const sceneId = body.querySelector('[name="sceneId"]').value || null;
          const sub = subSel.value;
          let added = 0;
          for (const f of chosen) {
            const kind = f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'image';
            const src = await readFileAsDataURL(f);
            const asset = {
              id: uid('asset'), name: f.name.replace(/\.[^.]+$/, ''), src, kind,
              sub: kindSel.value === 'auto' ? (kind === 'audio' ? 'sfx' : kind === 'video' ? 'wideo sceny' : 'kadr') : sub,
              desc: '', tags: [], sceneIds: sceneId ? [sceneId] : [], characterIds: Array.from(selectedChars),
              addedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), fav: false, local: true,
              duration: null, w: null, h: null, peaks: kind === 'audio' ? null : undefined,
            };
            if (asset.sub === 'kadr' && kind === 'audio') asset.sub = 'sfx';
            proj.assets.unshift(asset);
            if (sceneId) {
              const sc = proj.scenes.find((s) => s.id === sceneId);
              if (sc) sc.assetIds = [...(sc.assetIds || []), asset.id];
            }
            added++;
          }
          touch('media');
          logActivity({ kind: 'media', icon: 'upload', text: `Wgrano ${added} plik(ów) do biblioteki` });
          h.close();
          renderAll();
          toast(`Dodano ${added} plik(ów) do biblioteki.`, { kind: 'ok' });
        } },
      ],
    });
    setTimeout(() => drop.focus(), 60);
  }

  /* ---------------------------------------------------------- add by URL --- */
  function urlFlow() {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field span2"><label class="flabel">Adres pliku (URL)</label><input class="input" name="src" placeholder="https://… lub https://adrianmikigo-cloud.github.io/04/assets/img/…" autofocus></div>
        <div class="field span2"><label class="flabel">Nazwa</label><input class="input" name="name" placeholder="Nazwa materiału"></div>
        <div class="field"><label class="flabel">Typ</label><select class="select" name="kind"><option value="image">Grafika</option><option value="video">Wideo</option><option value="audio">Audio</option></select></div>
        <div class="field"><label class="flabel">Podkategoria</label><input class="input" name="sub" placeholder="np. referencja"></div>
        <div class="field span2"><label class="flabel">Opis</label><textarea class="textarea" name="desc" rows="2"></textarea></div>
        <div class="field span2"><label class="flabel">Scena</label><select class="select" name="sceneId"><option value="">— brak —</option>${proj.scenes.map((s) => `<option value="${s.id}">#${s.number} ${esc(s.title)}</option>`).join('')}</select></div>
      </div>
      <p class="tiny faint mt-sm">Zasoby z adresu (np. z repozytorium) nie są kopiowane — biblioteka tylko je indeksuje.</p>
    `;
    openModal({
      title: 'Dodaj materiał z adresu',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Dodaj', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          if (!v.src.trim()) { toast('Podaj adres pliku.', { kind: 'error' }); return; }
          proj.assets.unshift({
            id: uid('asset'), name: v.name || v.src.split('/').pop(), src: v.src, kind: v.kind, sub: v.sub, desc: v.desc,
            tags: [], sceneIds: v.sceneId ? [v.sceneId] : [], characterIds: [], addedAt: new Date().toISOString(), fav: false,
          });
          touch('media');
          h.close();
          renderAll();
          toast('Materiał dodany.', { kind: 'ok' });
        } },
      ],
    });
  }

  function editAsset(a) {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field span2"><label class="flabel">Nazwa</label><input class="input" name="name" value="${esc(a.name)}"></div>
        <div class="field"><label class="flabel">Kategoria</label><select class="select" name="kind">${Object.entries(KIND_META).map(([k, v]) => `<option value="${k}" ${a.kind === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Podkategoria</label><input class="input" name="sub" value="${esc(a.sub || '')}"></div>
        <div class="field span2"><label class="flabel">Opis</label><textarea class="textarea" name="desc" rows="2">${a.desc || ''}</textarea></div>
        <div class="field span2"><label class="flabel">Tagi (oddzielone przecinkami)</label><input class="input" name="tags" value="${esc((a.tags || []).join(', '))}"></div>
      </div>
    `;
    openModal({
      title: 'Edytuj materiał',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          Object.assign(a, { name: v.name, kind: v.kind, sub: v.sub, desc: v.desc, tags: v.tags.split(',').map((x) => x.trim()).filter(Boolean) });
          touch('media');
          h.close();
          renderAll();
          toast('Materiał zaktualizowany.', { kind: 'ok' });
        } },
      ],
    });
  }

  /* ------------------------------------------------------------- wiring ---- */
  $('[data-m="q"]', root).addEventListener('input', debounce((e) => { filters.q = e.target.value; renderAll(); }, 180));
  $('[data-m="character"]', root).addEventListener('change', (e) => { filters.character = e.target.value; renderAll(); });
  $('[data-m="status"]', root).addEventListener('change', (e) => { filters.status = e.target.value; renderAll(); });
  $('[data-m="sort"]', root).addEventListener('change', (e) => { filters.sort = e.target.value; renderAll(); });
  $('[data-m="fav"]', root).addEventListener('click', (e) => {
    filters.favOnly = !filters.favOnly;
    e.currentTarget.setAttribute('aria-pressed', String(filters.favOnly));
    renderAll();
  });
  $('[data-m="upload"]', root).addEventListener('click', uploadFlow);
  $('[data-m="import-url"]', root).addEventListener('click', urlFlow);
  $('[data-m="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Katalog materiałów (CSV)', icon: 'download', onClick: () => { exportCSV(mediaListRows(proj), `${safeName(proj.title)}-materialy.csv`); toast('CSV zapisany.', { kind: 'ok' }); } },
      { label: 'Katalog materiałów (JSON)', icon: 'download', onClick: () => {
        downloadFile(`${safeName(proj.title)}-materialy.json`, JSON.stringify(proj.assets.map((a) => ({ ...a, src: a.src.startsWith('data:') ? '[plik lokalny]' : a.src, peaks: undefined })), null, 2), 'application/json');
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });
  $$('[data-kind]', root).forEach((b) => b.addEventListener('click', () => {
    filters.kind = b.dataset.kind;
    filters.sub = 'all';
    $$('[data-kind]', root).forEach((x) => x.classList.toggle('is-active', x === b));
    renderAll();
  }));
  $$('[data-scene]', root).forEach((b) => b.addEventListener('click', () => {
    filters.scene = b.dataset.scene;
    $$('[data-scene]', root).forEach((x) => x.classList.toggle('is-active', x === b));
    renderAll();
  }));
  $$('[data-view]', root).forEach((b) => b.addEventListener('click', () => {
    viewMode = b.dataset.view;
    $$('[data-view]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderAll();
  }));

  ctx.setSubbar(html`
    <span class="badge">${filtered().length} materiałów w widoku</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Pamięć: ${fmtBytes(usageBytes())} · localStorage</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/storyboard">${icon('storyboard')} Storyboard</a>
    <a class="btn btn--sm btn--quiet" href="#/audio">${icon('audio')} Audio</a>
  `);

  renderAll();
}

/* ----------------------------------------------------------- asset detail -- */
function renderDetail(root, ctx, proj, id) {
  const a = proj.assets.find((x) => x.id === id);
  if (!a) {
    root.innerHTML = `<div class="page"><div class="empty"><div class="empty__icon">${icon('warning')}</div><h3>Nie znaleziono materiału</h3><div class="empty__actions"><a class="btn" href="#/media">Wróć do biblioteki</a></div></div></div>`;
    return;
  }
  const scenes = (a.sceneIds || []).map((sid) => proj.scenes.find((s) => s.id === sid)).filter(Boolean);
  const chars = (a.characterIds || []).map((cid) => proj.characters.find((c) => c.id === cid)).filter(Boolean);
  const shots = proj.shots.filter((s) => s.imageAssetId === a.id);
  const tracks = proj.audio.tracks.filter((t) => t.assetId === a.id);
  const prompts = proj.prompts.filter((p) => (p.assetIds || []).includes(a.id));

  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page">
      <div class="row mb-sm">
        <a class="btn btn--sm btn--quiet" href="#/media">${icon('arrow-left')} Biblioteka</a>
        <div class="subbar__spacer" style="flex:1"></div>
        <button class="btn btn--sm btn--ghost" type="button" data-a="edit">${icon('edit')} Edytuj metadane</button>
        <button class="btn btn--sm btn--ghost" type="button" data-a="delete">${icon('trash')} Usuń</button>
      </div>

      <div class="mdetail">
        <div class="mdetail__view">
          ${a.kind === 'image' ? html`<img src="${a.src}" alt="${esc(a.name)}" data-zoomimg>` : a.kind === 'video' ? html`<video src="${a.src}" controls preload="metadata"></video>` : html`
            <div class="mdetail__audio">
              <div class="mdetail__audioicon">${icon('audio')}</div>
              <div class="waveform waveform--lg">${waveformHTML(a.peaks, { count: 80 })}</div>
              <button class="btn btn--primary" type="button" data-play>${icon('play')} Odtwórz</button>
              <audio src="${a.src}" controls style="width:100%;margin-top:12px"></audio>
            </div>`}
        </div>
        <div class="mdetail__info">
          <div class="detailhead__meta">
            <span class="eyebrow">${KIND_META[a.kind].label.toUpperCase()}${a.sub ? ` · ${esc(a.sub.toUpperCase())}` : ''}</span>
            ${a.fav ? html`<span class="badge badge--accent">${icon('heart-filled')} ulubione</span>` : ''}
          </div>
          <h1>${esc(a.name)}</h1>
          <p class="muted">${esc(a.desc || 'Brak opisu.')}</p>

          <div class="kvtable">
            <div><span>Typ</span><b>${KIND_META[a.kind].label}${a.sub ? ` · ${esc(a.sub)}` : ''}</b></div>
            <div><span>Dodano</span><b>${fmtDate(a.addedAt)}</b></div>
            <div><span>Źródło</span><b>${a.local ? 'plik lokalny (upload)' : 'biblioteka projektu'}</b></div>
            ${a.w ? html`<div><span>Wymiary</span><b>${a.w} × ${a.h} px</b></div>` : ''}
            ${a.duration ? html`<div><span>Czas</span><b>${Math.floor(a.duration / 60)}:${String(Math.round(a.duration % 60)).padStart(2, '0')}</b></div>` : ''}
            <div><span>Adres</span><b class="mono tiny" style="word-break:break-all">${esc(a.src.startsWith('data:') ? '[plik lokalny w localStorage]' : a.src)}</b></div>
          </div>

          ${(a.tags || []).length ? html`<div class="chiprow mt-sm">${a.tags.map((t) => `<span class="chip chip--xs">${esc(t)}</span>`).join('')}</div>` : ''}

          <div class="mdetail__section">
            <h4>${icon('link')} Użycie — materiał → projekt</h4>
            <div class="rows">
              ${scenes.length ? scenes.map((s) => html`<button class="rowitem" type="button" data-scene="${s.id}"><span class="rowitem__main"><strong>Scena #${s.number} ${esc(s.title)}</strong><span>${esc(s.locationName)}</span></span>${icon('chevron-right')}</button>`).join('')
                : `<p class="small muted">Nieprzypisany do żadnej sceny.</p>`}
            </div>
          </div>

          ${chars.length ? html`<div class="mdetail__section"><h4>${icon('users')} Postacie</h4><div class="chiprow">${chars.map((c) => `<button class="chip" type="button" data-char="${c.id}">${c.portrait ? `<img src="${c.portrait}" style="width:16px;height:16px;border-radius:50%;object-fit:cover">` : ''}${esc(c.name)}</button>`).join('')}</div></div>` : ''}

          <div class="mdetail__section">
            <h4>${icon('film')} Powiązania techniczne</h4>
            <div class="rows">
              <div class="rowitem"><span class="rowitem__main"><strong>Ujęcia</strong><span>${shots.length ? shots.map((s) => `#${s.number}`).join(', ') : 'brak'}</span></span><a class="btn btn--sm btn--quiet" href="#/storyboard">${icon('storyboard')}</a></div>
              <div class="rowitem"><span class="rowitem__main"><strong>Ścieżki audio</strong><span>${tracks.length ? tracks.map((t) => esc(t.name)).join(', ') : 'brak'}</span></span><a class="btn btn--sm btn--quiet" href="#/audio">${icon('audio')}</a></div>
              <div class="rowitem"><span class="rowitem__main"><strong>Prompty</strong><span>${prompts.length ? prompts.map((p) => esc(p.title)).join(', ') : 'brak'}</span></span><a class="btn btn--sm btn--quiet" href="#/prompts">${icon('sparkles')}</a></div>
            </div>
          </div>

          <div class="row mt">
            <button class="btn btn--sm" type="button" data-a="scene">${icon('scenes')} Przypisz do sceny</button>
            <button class="btn btn--sm" type="button" data-a="char">${icon('users')} Przypisz do postaci</button>
            <button class="btn btn--sm" type="button" data-a="fav">${icon(a.fav ? 'heart-filled' : 'heart')} ${a.fav ? 'Usuń z ulubionych' : 'Do ulubionych'}</button>
            <button class="btn btn--sm" type="button" data-a="prompt">${icon('sparkles')} Zbuduj prompt</button>
          </div>
        </div>
      </div>
    </div>
  `;

  $('[data-zoomimg]')?.addEventListener('click', () => previewMedia({ src: a.src, title: a.name, caption: a.desc }));
  $('[data-play]')?.addEventListener('click', () => play({ id: a.id, src: a.src, title: a.name, subtitle: a.sub, peaks: a.peaks }));
  $$('[data-scene]', root).forEach((b) => b.addEventListener('click', () => go('scenes', b.dataset.scene)));
  $$('[data-char]', root).forEach((b) => b.addEventListener('click', () => go('characters', b.dataset.char)));
  $('[data-a="fav"]')?.addEventListener('click', () => { a.fav = !a.fav; touch('media'); renderDetail(root, ctx, proj, id); });
  $('[data-a="edit"]')?.addEventListener('click', () => {
    const body = document.createElement('div');
    body.innerHTML = `<div class="fieldgrid">
      <div class="field span2"><label class="flabel">Nazwa</label><input class="input" name="name" value="${esc(a.name)}"></div>
      <div class="field"><label class="flabel">Kategoria</label><select class="select" name="kind">${Object.entries(KIND_META).map(([k, v]) => `<option value="${k}" ${a.kind === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
      <div class="field"><label class="flabel">Podkategoria</label><input class="input" name="sub" value="${esc(a.sub || '')}"></div>
      <div class="field span2"><label class="flabel">Opis</label><textarea class="textarea" name="desc" rows="3">${a.desc || ''}</textarea></div>
      <div class="field span2"><label class="flabel">Tagi (po przecinku)</label><input class="input" name="tags" value="${esc((a.tags || []).join(', '))}"></div>
    </div>`;
    openModal({
      title: 'Metadane materiału',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          Object.assign(a, { name: v.name, kind: v.kind, sub: v.sub, desc: v.desc, tags: v.tags.split(',').map((x) => x.trim()).filter(Boolean) });
          touch('media');
          h.close();
          renderDetail(root, ctx, proj, id);
          toast('Zapisano metadane.', { kind: 'ok' });
        } },
      ],
    });
  });
  $('[data-a="delete"]')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Usunąć materiał?', message: `„${a.name}” zostanie usunięty z biblioteki.`, confirmLabel: 'Usuń', danger: true });
    if (!ok) return;
    proj.assets = proj.assets.filter((x) => x.id !== a.id);
    touch('media');
    go('media');
  });
  $('[data-a="scene"]')?.addEventListener('click', () => {
    const sel = new Set(a.sceneIds || []);
    const body = document.createElement('div');
    body.innerHTML = `<div class="chipselect">${proj.scenes.map((s) => `<button class="chip" type="button" data-s="${s.id}" aria-pressed="${sel.has(s.id)}">#${s.number} ${esc(s.title)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-s]').forEach((chip) => chip.addEventListener('click', () => {
      const sid = chip.dataset.s;
      if (sel.has(sid)) sel.delete(sid); else sel.add(sid);
      chip.setAttribute('aria-pressed', String(sel.has(sid)));
    }));
    openModal({
      title: 'Sceny dla materiału',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => { a.sceneIds = Array.from(sel); touch('media'); h.close(); renderDetail(root, ctx, proj, id); } },
      ],
    });
  });
  $('[data-a="char"]')?.addEventListener('click', () => {
    const sel = new Set(a.characterIds || []);
    const body = document.createElement('div');
    body.innerHTML = `<div class="chipselect">${proj.characters.map((c) => `<button class="chip" type="button" data-cc="${c.id}" aria-pressed="${sel.has(c.id)}">${esc(c.name)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-cc]').forEach((chip) => chip.addEventListener('click', () => {
      const cid = chip.dataset.cc;
      if (sel.has(cid)) sel.delete(cid); else sel.add(cid);
      chip.setAttribute('aria-pressed', String(sel.has(cid)));
    }));
    openModal({
      title: 'Postacie dla materiału',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => { a.characterIds = Array.from(sel); touch('media'); h.close(); renderDetail(root, ctx, proj, id); } },
      ],
    });
  });
  $('[data-a="prompt"]')?.addEventListener('click', async () => {
    const sc = scenes[0];
    const ch = chars[0];
    const prompt = [
      `Cinematic still, ${a.name}`,
      ch ? `Character: ${ch.lookPrompt || ch.appearance || ch.name}` : '',
      sc ? `Scene ${sc.number}: ${sc.locationName}, ${sc.timeOfDay}, ${sc.description?.slice(0, 120)}` : '',
      a.desc || '',
      'Style: cool Warsaw night, 35mm film grain, cinematic lighting',
    ].filter(Boolean).join('. ');
    await copyText(prompt);
    toast('Prompt zbudowany ze sceny i postaci — skopiowany.', { kind: 'ok', timeout: 2200 });
  });

  ctx.setSubbar(html`
    <a class="btn btn--sm btn--quiet" href="#/media">${icon('arrow-left')} Biblioteka</a>
    <div class="divider--v"></div>
    <span class="badge">${KIND_META[a.kind].label}</span>
    ${a.sub ? html`<span class="badge">${esc(a.sub)}</span>` : ''}
    <span class="badge">${a.local ? 'plik lokalny' : 'zasób projektu'}</span>
    <div class="subbar__spacer"></div>
    <span class="tiny faint">Użyty w ${scenes.length} scenach · ${chars.length} postaciach</span>
  `);
}
