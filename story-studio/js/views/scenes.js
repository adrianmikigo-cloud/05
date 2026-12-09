/* ==========================================================================
   STORY STUDIO — Scenes
   Full scene database with 4 view modes (cards, list, timeline, storyboard),
   drag-and-drop reordering, rich scene detail panel (props, emotions,
   graphics/video/music/SFX needs, status, beats), linked characters,
   storyboard, reference media, director notes and completeness meter.
   ========================================================================== */
import { $, $$, esc, html, icon, fmtClock, fmtRelative, fmtDateTime, uid, matches, clamp, debounce, countLabel, plural, posterFor } from '../core/utils.js';
import { current, touch, logActivity, flushSave } from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, statusBadge, readForm, formDialog, promptDialog,
  openInspector, previewMedia, STATUS_META, enableListDnD,
} from '../core/ui.js';
import { waveformHTML } from '../core/audio.js';
import { sceneListRows, exportCSV, safeName, sceneSheetBlocks, exportPDF, exportDOCX, actName } from '../export/exporters.js';
import { go } from '../core/nav.js';

let filter = { q: '', actId: 'all', status: 'all', sort: 'number' };
let viewMode = 'cards';
let audioCatFilter = 'all';

const STATUSES = Object.keys(STATUS_META);

export function sceneCompleteness(proj, scene) {
  const shots = proj.shots.filter((s) => s.sceneId === scene.id);
  const tracks = proj.audio.tracks.filter((x) => x.sceneId === scene.id);
  const assets = proj.assets.filter((a) => (a.sceneIds || []).includes(scene.id));
  const charIds = scene.characterIds || [];
  const checks = [
    { key: 'description', label: 'Opis akcji', ok: !!(scene.description && scene.description.length > 20), mod: 'scenes', hint: 'Uzupełnij opis akcji' },
    { key: 'characters', label: 'Postacie', ok: charIds.length > 0, mod: 'scenes', hint: 'Przypisz postacie' },
    { key: 'storyboard', label: 'Storyboard', ok: shots.length > 0, mod: 'storyboard', hint: 'Dodaj ujęcia' },
    { key: 'graphics', label: 'Grafiki', ok: assets.some((a) => a.kind === 'image') || !!scene.visualRef, mod: 'media', hint: 'Dodaj grafiki referencyjne' },
    { key: 'video', label: 'Wideo', ok: assets.some((a) => a.kind === 'video'), mod: 'media', hint: 'Dodaj materiał wideo' },
    { key: 'dialogue', label: 'Dialogi', ok: tracks.some((t) => t.cat === 'dialogue'), mod: 'audio', hint: 'Przypisz dialogi' },
    { key: 'music', label: 'Muzyka', ok: tracks.some((t) => t.cat === 'music'), mod: 'audio', hint: 'Przypisz muzykę' },
    { key: 'sfx', label: 'Efekty dźwiękowe', ok: tracks.some((t) => t.cat === 'sfx'), mod: 'audio', hint: 'Przypisz SFX' },
  ];
  const done = checks.filter((c) => c.ok).length;
  return { checks, done, total: checks.length, pct: Math.round((done / checks.length) * 100) };
}

function actOf(proj, scene) {
  return proj.acts.find((a) => a.id === scene.actId);
}

/* ============================== LIST ===================================== */
export function render(root, ctx) {
  const proj = current();
  if (ctx.route.param) {
    renderDetail(root, ctx, proj, ctx.route.param);
    return;
  }
  root.dataset.mode = 'scroll';
  const acts = proj.acts;

  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">SYSTEM SCEN</span><span class="badge">${proj.scenes.length} ${plural(proj.scenes.length, 'scena', 'sceny', 'scen')}</span></div>
          <h1>Sceny</h1>
          <p class="pagehead__sub">Każda scena ma własną kartę: obsada, emocje, rekwizyty, wymagane grafiki, storyboard, audio i status realizacji.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-sc="export">${icon('download')}<span>Eksport CSV</span></button>
          <button class="btn btn--primary" type="button" data-sc="new">${icon('plus')}<span>Nowa scena</span></button>
        </div>
      </div>

      <div class="filterbar">
        <div class="searchbox" style="flex:1 1 240px;max-width:320px">
          ${icon('search')}<input type="search" data-sc="search" placeholder="Szukaj scen, lokacji, tagów…" value="${esc(filter.q)}" aria-label="Szukaj scen" />
        </div>
        <select class="select input--sm" data-sc="act" aria-label="Akt">
          <option value="all">Wszystkie akty</option>
          ${acts.map((a) => `<option value="${a.id}" ${filter.actId === a.id ? 'selected' : ''}>${esc(a.title)}</option>`).join('')}
        </select>
        <select class="select input--sm" data-sc="status" aria-label="Status">
          <option value="all">Wszystkie statusy</option>
          ${STATUSES.map((s) => `<option value="${s}" ${filter.status === s ? 'selected' : ''}>${STATUS_META[s].pl}</option>`).join('')}
        </select>
        <select class="select input--sm" data-sc="sort" aria-label="Sortuj">
          <option value="number" ${filter.sort === 'number' ? 'selected' : ''}>Numer sceny</option>
          <option value="title" ${filter.sort === 'title' ? 'selected' : ''}>Tytuł</option>
          <option value="duration" ${filter.sort === 'duration' ? 'selected' : ''}>Czas trwania</option>
          <option value="status" ${filter.sort === 'status' ? 'selected' : ''}>Status</option>
        </select>
        <div class="subbar__spacer"></div>
        <div class="seg" role="group" aria-label="Widok">
          <button type="button" data-view="cards" aria-pressed="${viewMode === 'cards'}" title="Karty">${icon('cards')}</button>
          <button type="button" data-view="list" aria-pressed="${viewMode === 'list'}" title="Lista">${icon('list')}</button>
          <button type="button" data-view="timeline" aria-pressed="${viewMode === 'timeline'}" title="Oś czasu">${icon('timeline')}</button>
          <button type="button" data-view="storyboard" aria-pressed="${viewMode === 'storyboard'}" title="Storyboard">${icon('storyboard')}</button>
        </div>
      </div>

      <div data-sc="content"></div>
    </div>
  `;

  const content = $('[data-sc="content"]', root);

  function list() {
    let scenes = [...proj.scenes];
    if (filter.actId !== 'all') scenes = scenes.filter((s) => s.actId === filter.actId);
    if (filter.status !== 'all') scenes = scenes.filter((s) => s.status === filter.status);
    if (filter.q) scenes = scenes.filter((s) => matches(`${s.number} ${s.title} ${s.locationName} ${s.description} ${s.logline} ${(s.tags || []).join(' ')} ${(s.emotions || []).join(' ')}`, filter.q));
    if (filter.sort === 'title') scenes.sort((a, b) => a.title.localeCompare(b.title, 'pl'));
    else if (filter.sort === 'duration') scenes.sort((a, b) => b.duration - a.duration);
    else if (filter.sort === 'status') scenes.sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
    else scenes.sort((a, b) => a.number - b.number);
    return scenes;
  }

  function renderContent() {
    const scenes = list();
    if (!scenes.length) {
      content.innerHTML = `<div class="empty"><div class="empty__icon">${icon('scenes')}</div><h3>Brak scen</h3><p>Zmień filtr lub dodaj pierwszą scenę.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-sc="new">${icon('plus')} Nowa scena</button></div></div>`;
        $('[data-sc="new"]', content)?.addEventListener('click', newSceneFlow);
      return;
    }
    if (viewMode === 'cards') content.innerHTML = cardsHTML(scenes);
    else if (viewMode === 'list') content.innerHTML = listHTML(scenes);
    else if (viewMode === 'timeline') content.innerHTML = timelineHTML(scenes);
    else content.innerHTML = storyboardHTML(scenes);
    wire(scenes);
  }

  function cardsHTML(scenes) {
    return `<div class="scene-grid">${scenes.map((s) => {
      const comp = sceneCompleteness(proj, s);
      return html`
      <article class="scenecard" data-id="${s.id}" tabindex="0">
        <div class="scenecard__art">
          ${s.visualRef ? html`<img src="${s.visualRef}" alt="" loading="lazy" />` : ''}
          <span class="scenecard__num">#${s.number} · ${s.interior}/${s.timeOfDay}</span>
          <span class="scenecard__status">${statusBadge(s.status)}</span>
          <span class="scenecard__dur">${fmtClock(s.duration)}</span>
        </div>
        <div class="scenecard__body">
          <h3>${esc(s.title)}</h3>
          <div class="scenecard__meta">
            ${icon('location')}${esc((s.locationName || '').slice(0, 38))}
          </div>
          <div class="scenecard__meta">
            <span class="avatars">${(s.characterIds || []).slice(0, 5).map((id) => {
              const c = proj.characters.find((x) => x.id === id);
              if (!c) return '';
              return c.portrait ? html`<span class="avatar avatar--sm" title="${c.name}"><img src="${c.portrait}" alt=""></span>` : html`<span class="avatar avatar--sm" title="${c.name}">${c.name[0]}</span>`;
            })}</span>
            <span class="dot"></span>
            <span>${(s.beats || []).length} beatów</span>
          </div>
          <div class="scenecard__foot">
            <span class="minicheck"><i><b style="width:${comp.pct}%"></b></i>${comp.done}/${comp.total}</span>
            <span class="badge badge--sm">${(s.shotIds || []).length} ujęć</span>
            <span class="subbar__spacer" style="flex:1"></span>
            <button class="iconbtn iconbtn--sm" type="button" data-nav="storyboard" data-param="${s.id}" title="Storyboard">${icon('storyboard')}</button>
            <button class="iconbtn iconbtn--sm" type="button" data-menu="${s.id}" aria-label="Więcej">${icon('more')}</button>
          </div>
        </div>
      </article>`;
    }).join('')}</div>`;
  }

  function listHTML(scenes) {
    return html`<div class="stable">
      <div class="stable__scroll">
        <table class="stable__table">
          <thead><tr>
            <th>#</th><th>Scena</th><th>Lokacja</th><th>Akt</th><th>Postacie</th><th>Czas</th><th>Status</th><th>Kompletność</th><th></th>
          </tr></thead>
          <tbody>
            ${scenes.map((s) => {
              const comp = sceneCompleteness(proj, s);
              return html`<tr data-id="${s.id}" tabindex="0">
                <td>${s.number}</td>
                <td><div class="cell-title">
                  ${s.visualRef ? html`<img class="thumb" src="${s.visualRef}" alt="" loading="lazy">` : ''}
                  <div><strong>${esc(s.title)}</strong><small>${esc(s.logline || s.description || '').slice(0, 56)}</small></div>
                </div></td>
                <td>${esc((s.locationName || '').slice(0, 28))}</td>
                <td>${esc((actOf(proj, s)?.title || '—').replace(/^Akt /, 'Akt '))}</td>
                <td><span class="avatars">${(s.characterIds || []).slice(0, 5).map((id) => {
                  const c = proj.characters.find((x) => x.id === id);
                  return c ? html`<span class="avatar avatar--sm" title="${c.name}">${c.portrait ? html`<img src="${c.portrait}" alt="">` : c.name[0]}</span>` : '';
                })}</span></td>
                <td class="tabnum">${fmtClock(s.duration)}</td>
                <td>${statusBadge(s.status)}</td>
                <td><span class="minibar"><span class="progress"><i style="width:${comp.pct}%"></i></span><b>${comp.pct}%</b></span></td>
                <td><button class="iconbtn iconbtn--sm" type="button" data-menu="${s.id}" aria-label="Więcej">${icon('more')}</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  function timelineHTML(scenes) {
    const total = scenes.reduce((n, s) => n + (s.duration || 0), 0) || 1;
    return html`
      <div class="card">
        <div class="card__head"><h3>${icon('timeline')} Oś czasu scen</h3><span class="spacer"></span><span class="badge">${fmtClock(total)} łącznie</span></div>
        <div class="card__body">
          <div class="timeline-rows" style="display:flex;flex-direction:column;gap:10px">
            ${scenes.map((s) => {
              const pct = clamp(((s.duration || 0) / total) * 100, 3, 100);
              return html`<div class="row" data-id="${s.id}" role="button" tabindex="0" style="cursor:pointer">
                <span class="mono" style="width:36px;color:var(--ink-faint);flex:0 0 auto">${s.number}</span>
                <span style="width:200px;flex:0 0 auto;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.title)}</span>
                <span style="flex:1;height:16px;background:color-mix(in srgb,var(--ink) 7%,transparent);border-radius:5px;position:relative;min-width:60px">
                  <i style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;border-radius:5px;background:linear-gradient(90deg,var(--accent-soft),var(--accent));opacity:.85"></i>
                </span>
                <span class="mono" style="width:56px;text-align:right;flex:0 0 auto;color:var(--ink-mute)">${fmtClock(s.duration)}</span>
                <span style="flex:0 0 auto">${statusBadge(s.status)}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function storyboardHTML(scenes) {
    return html`<div class="stack">
      ${scenes.map((s) => {
        const shots = proj.shots.filter((x) => x.sceneId === s.id).sort((a, b) => a.number - b.number);
        return html`
          <div class="card">
            <div class="card__head">
              <h3>${icon('storyboard')} #${s.number} ${esc(s.title)}</h3>
              <span class="badge">${shots.length} ujęć</span>
              <span class="spacer"></span>
              <a class="btn btn--sm btn--ghost" href="#/storyboard/${s.id}">Otwórz storyboard ${icon('arrow-up-right')}</a>
            </div>
            <div class="card__body">
              ${shots.length ? html`<div class="strip">
                ${shots.map((sh) => html`<div class="strip__item" data-shot-scene="${s.id}">
                  ${sh.image ? html`<img src="${sh.image}" alt="" loading="lazy">` : html`<div style="aspect-ratio:16/9;display:grid;place-content:center;background:var(--surface-3);color:var(--ink-faint)">${icon('image')}</div>`}
                  <span>${sh.number}. ${esc(sh.title)}</span>
                  <small>${sh.cameraPosition || ''} · ${sh.duration}s</small>
                </div>`)}
              </div>` : html`<p class="small muted">Brak ujęć — dodaj je w module Storyboard.</p>`}
            </div>
          </div>`;
      }).join('')}
    </div>`;
  }

  function wire(scenes) {
    $$('[data-id]', content).forEach((el) => {
      if (el.tagName === 'TR' || el.classList.contains('scenecard') || el.classList.contains('scenecard__body')) {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-menu],[data-nav]')) return;
          go('scenes', el.dataset.id);
        });
      }
    });
    $$('[data-nav]', content).forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      go(el.dataset.nav, el.dataset.param);
    }));
    $$('[data-menu]', content).forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      sceneMenu(el.dataset.menu, el);
    }));
    $$('[data-shot-scene]', content).forEach((el) => el.addEventListener('click', () => go('storyboard', el.dataset.shotScene)));
    // drag & drop reordering in timeline / storyboard modes
    if (viewMode === 'timeline' || viewMode === 'storyboard') {
      const rows = $('.timeline-rows', content);
      if (rows) {
        enableListDnD(rows, {
          itemSelector: '.row',
          onReorder: (id, insertion) => {
            const ordered = $$('.row', rows).map((el) => el.dataset.id);
            reorderScenes(ordered);
          },
        });
      }
    }
  }

  function reorderScenes(orderedIds) {
    // keep scenes not visible in the current filter in their relative slots
    const all = proj.scenes;
    const visible = new Set(orderedIds);
    const hidden = all.filter((s) => !visible.has(s.id));
    const byId = new Map(all.map((s) => [s.id, s]));
    const rebuilt = orderedIds.map((id) => byId.get(id)).filter(Boolean);
    // merge hidden scenes back by their original index
    const out = [];
    let v = 0;
    let h = 0;
    for (let i = 0; i < all.length; i++) {
      const orig = all[i];
      if (visible.has(orig.id)) out.push(rebuilt[v++]);
      else out.push(hidden[h++]);
    }
    proj.scenes = out.filter(Boolean);
    proj.scenes.forEach((s, i) => { s.number = i + 1; });
    proj.timeline.order = proj.scenes.map((s) => s.id);
    touch('scenes:reorder');
    logActivity({ kind: 'scene', icon: 'scenes', text: 'Zmieniono kolejność scen (drag & drop)' });
    renderContent();
    toast('Kolejność scen zmieniona.', { kind: 'ok', timeout: 1600 });
  }

  function sceneMenu(id, anchor) {
    const s = proj.scenes.find((x) => x.id === id);
    if (!s) return;
    contextMenu([
      { label: 'Otwórz kartę sceny', icon: 'arrow-up-right', onClick: () => go('scenes', id) },
      { label: 'Storyboard ujęć', icon: 'storyboard', onClick: () => go('storyboard', id) },
      { label: 'Ścieżki audio', icon: 'audio', onClick: () => go('audio', id) },
      { label: 'Multimedia sceny', icon: 'image', onClick: () => go('media', null, null, { scene: id }) },
      null,
      { label: 'Duplikuj scenę', icon: 'copy', onClick: () => duplicateScene(s) },
      { label: 'Ustaw status…', icon: 'flag', onClick: () => statusMenu(s, anchor) },
      { label: 'Eksport sceny (PDF)', icon: 'download', onClick: () => exportScenePDF(s) },
      { label: 'Eksport sceny (DOCX)', icon: 'download', onClick: () => exportSceneDOCX(s) },
      null,
      { label: 'Usuń scenę', icon: 'trash', danger: true, onClick: () => removeScene(s) },
    ], { anchor, align: 'end' });
  }

  function statusMenu(s, anchor) {
    contextMenu(STATUSES.map((st) => ({
      label: STATUS_META[st].pl,
      icon: 'flag',
      checked: s.status === st,
      onClick: () => {
        s.status = st;
        touch('scenes');
        renderContent();
        toast(`Status sceny: ${STATUS_META[st].pl}`, { kind: 'ok', timeout: 1400 });
      },
    })), { anchor, align: 'end' });
  }

  function duplicateScene(s) {
    const copy = JSON.parse(JSON.stringify(s));
    copy.id = uid('scene');
    copy.number = proj.scenes.length + 1;
    copy.title = `${s.title} (kopia)`;
    copy.status = 'idea';
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    copy.shotIds = [];
    // duplicate shots
    const newShots = [];
    for (const sh of proj.shots.filter((x) => x.sceneId === s.id)) {
      const sc = { ...JSON.parse(JSON.stringify(sh)), id: uid('shot'), sceneId: copy.id };
      newShots.push(sc);
    }
    proj.shots.push(...newShots);
    copy.shotIds = newShots.map((x) => x.id);
    const i = proj.scenes.indexOf(s);
    proj.scenes.splice(i + 1, 0, copy);
    proj.timeline.order = proj.scenes.map((x) => x.id);
    touch('scenes');
    renderContent();
    toast('Scena zduplikowana.', { kind: 'ok' });
  }

  async function removeScene(s) {
    const ok = await confirmDialog({
      title: `Usunąć scenę #${s.number}?`,
      message: `„${s.title}” i jej ${proj.shots.filter((x) => x.sceneId === s.id).length} ujęć zostanie usuniętych. Materiały w bibliotece pozostaną.`,
      confirmLabel: 'Usuń scenę',
      danger: true,
    });
    if (!ok) return;
    proj.scenes = proj.scenes.filter((x) => x.id !== s.id);
    proj.shots = proj.shots.filter((x) => x.sceneId !== s.id);
    proj.scenes.forEach((x, i) => { x.number = i + 1; });
    proj.timeline.order = proj.scenes.map((x) => x.id);
    for (const a of proj.assets) a.sceneIds = (a.sceneIds || []).filter((id) => id !== s.id);
    for (const t of proj.audio.tracks) if (t.sceneId === s.id) t.sceneId = null;
    touch('scenes');
    renderContent();
    toast('Scena usunięta.', { kind: 'ok' });
  }

  function exportScenePDF(s) {
    const blocks = sceneSheetBlocks(proj, s);
    import('../export/exporters.js').then(({ exportPDF, safeName }) => {
      exportPDF(blocks, `${safeName(proj.title)}-scena-${String(s.number).padStart(2, '0')}.pdf`, {
        title: `${proj.title} — Scena ${s.number}`,
        footer: `${proj.title} · scena ${s.number}`,
        meta: 'Karta sceny · STORY STUDIO',
      }).then(() => toast('Karta sceny zapisana jako PDF.', { kind: 'ok' })).catch((e) => toast(`Błąd PDF: ${e.message}`, { kind: 'error' }));
    });
  }
  function exportSceneDOCX(s) {
    const blocks = sceneSheetBlocks(proj, s);
    import('../export/exporters.js').then(({ exportDOCX, safeName }) => {
      exportDOCX(blocks, `${safeName(proj.title)}-scena-${String(s.number).padStart(2, '0')}.docx`, { title: `${proj.title} — Scena ${s.number}`, footer: proj.title });
      toast('Karta sceny zapisana jako DOCX.', { kind: 'ok' });
    });
  }

  // events
  $('[data-sc="search"]', root).addEventListener('input', debounce((e) => { filter.q = e.target.value; renderContent(); }, 200));
  $('[data-sc="act"]', root).addEventListener('change', (e) => { filter.actId = e.target.value; renderContent(); });
  $('[data-sc="status"]', root).addEventListener('change', (e) => { filter.status = e.target.value; renderContent(); });
  $('[data-sc="sort"]', root).addEventListener('change', (e) => { filter.sort = e.target.value; renderContent(); });
  $('[data-sc="new"]', root).addEventListener('click', () => newSceneFlow());
  $('[data-sc="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Lista scen (CSV)', icon: 'download', onClick: () => exportCSV(sceneListRows(proj), `${safeName(proj.title)}-sceny.csv`) },
      { label: 'Wszystkie karty scen (PDF)', icon: 'download', onClick: () => {
        const blocks = [];
        for (const s of [...proj.scenes].sort((a, b) => a.number - b.number)) {
          blocks.push(...sceneSheetBlocks(proj, s));
          blocks.push({ type: 'pagebreak' });
        }
        import('../export/exporters.js').then(({ exportPDF }) => exportPDF(blocks, `${safeName(proj.title)}-sceny.pdf`, { title: 'Karty scen', footer: proj.title, meta: 'STORY STUDIO' }).then(() => toast('PDF z kartami scen zapisany.', { kind: 'ok' })));
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });
  $$('[data-view]', root).forEach((b) => b.addEventListener('click', () => {
    viewMode = b.dataset.view;
    $$('[data-view]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderContent();
  }));

  ctx.setSubbar(html`
    <span class="badge">${filteredTotal()} scen w widoku</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Przeciągnij sceny w widoku osi czasu, aby zmienić kolejność.</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/script">${icon('script')} Scenariusz</a>
    <a class="btn btn--sm btn--quiet" href="#/timeline">${icon('timeline')} Montaż</a>
  `);
  function filteredTotal() {
    return list().length;
  }

  renderContent();
}

/* ============================== NEW SCENE =============================== */
export function newSceneFlow(prefill = {}) {
  const proj = current();
  if (!proj) return;
  const nextNum = proj.scenes.length ? Math.max(...proj.scenes.map((s) => s.number)) + 1 : 1;
  const body = document.createElement('div');
  const options = {
    interior: ['EXT', 'INT', 'INT/EXT'],
    time: ['DZIEŃ', 'NOC', 'ŚWIT', 'ZMierzch', 'PORANEK', 'WIECZÓR', 'ZMIERZCH'],
  };
  body.innerHTML = html`
    <div class="fieldgrid">
      <div class="field span2"><label class="flabel" for="ns-title">Tytuł sceny</label><input class="input" id="ns-title" name="title" autofocus placeholder="np. Nocny tramwaj" /></div>
      <div class="field"><label class="flabel" for="ns-num">Numer</label><input class="input" id="ns-num" name="number" type="number" value="${nextNum}" min="1" /></div>
      <div class="field"><label class="flabel" for="ns-act">Akt</label><select class="select" id="ns-act" name="actId">${proj.acts.map((a) => `<option value="${a.id}">${esc(a.title)}</option>`).join('')}</select></div>
      <div class="field"><label class="flabel" for="ns-int">Wnętrze / zewnętrze</label><select class="select" id="ns-int" name="interior">${options.interior.map((o) => `<option value="${o}">${o === 'EXT' ? 'ZEWN. (EXT)' : o === 'INT' ? 'WN. (INT)' : 'WN./ZEWN.'}</option>`).join('')}</select></div>
      <div class="field"><label class="flabel" for="ns-time">Pora dnia</label><select class="select" id="ns-time" name="timeOfDay">${options.time.map((o) => `<option value="${o}">${o}</option>`).join('')}</select></div>
      <div class="field span2"><label class="flabel" for="ns-loc">Lokacja</label><input class="input" id="ns-loc" name="locationName" placeholder="np. Śródmieście → Powiśle, godz. 1:00" /></div>
      <div class="field span2"><label class="flabel" for="ns-desc">Opis akcji</label><textarea class="textarea" id="ns-desc" name="description" rows="3" placeholder="Co widzimy i co się dzieje."></textarea></div>
      <div class="field"><label class="flabel" for="ns-dur">Czas (s)</label><input class="input" id="ns-dur" name="duration" type="number" value="${proj.settings.defaultDuration || 30}" min="0" /></div>
      <div class="field"><label class="flabel" for="ns-status">Status</label><select class="select" id="ns-status" name="status">${STATUSES.map((s) => `<option value="${s}" ${s === 'idea' ? 'selected' : ''}>${STATUS_META[s].pl}</option>`).join('')}</select></div>
      <div class="field span2"><label class="flabel">Postacie w scenie</label>
        <div class="chipselect" data-chars>${proj.characters.map((c) => `<button class="chip" type="button" data-char="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('') || '<span class="small faint">Brak postaci — dodaj je w module Postacie.</span>'}</div>
      </div>
    </div>
  `;
  const selectedChars = new Set(prefill.characterIds || []);
  body.querySelectorAll('[data-char]').forEach((chip) => {
    chip.setAttribute('aria-pressed', String(selectedChars.has(chip.dataset.char)));
    chip.addEventListener('click', () => {
      const id = chip.dataset.char;
      if (selectedChars.has(id)) selectedChars.delete(id);
      else selectedChars.add(id);
      chip.setAttribute('aria-pressed', String(selectedChars.has(id)));
    });
  });
  if (prefill.title) body.querySelector('[name="title"]').value = prefill.title;
  if (prefill.locationName) body.querySelector('[name="locationName"]').value = prefill.locationName;

  const m = openModal({
    title: 'Nowa scena',
    subtitle: 'Scena zostanie dodana do projektu i osi montażu.',
    body,
    size: 'md',
    actions: [
      { label: 'Anuluj', onClick: (h) => h.close() },
      { label: 'Utwórz scenę', variant: 'primary', icon: 'plus', onClick: (h) => {
        const values = readForm(body);
        if (!values.title.trim()) {
          toast('Podaj tytuł sceny.', { kind: 'error' });
          body.querySelector('[name="title"]').focus();
          return;
        }
        const scene = {
          id: uid('scene'),
          number: Number(values.number) || nextNum,
          actId: values.actId,
          chapterId: null,
          title: values.title.trim(),
          slug: values.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40),
          interior: values.interior,
          timeOfDay: values.timeOfDay,
          locationName: values.locationName,
          locationId: null,
          description: values.description,
          logline: '',
          synopsis: '',
          emotions: [],
          movements: '',
          beats: [],
          props: [],
          graphicsNeeds: '',
          videoNeeds: '',
          music: '',
          sfx: '',
          duration: Number(values.duration) || 30,
          status: values.status,
          directorNotes: '',
          storyboardNotes: '',
          characterIds: Array.from(selectedChars),
          assetIds: [],
          shotIds: [],
          tags: [],
          visualRef: null,
          locationRef: null,
          keyframes: [],
          color: 'var(--accent)',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        proj.scenes.push(scene);
        proj.scenes.sort((a, b) => a.number - b.number);
        proj.timeline.order = proj.scenes.map((s) => s.id);
        touch('scenes');
        logActivity({ kind: 'scene', icon: 'scenes', text: `Dodano scenę #${scene.number} „${scene.title}”` });
        h.close();
        toast('Scena utworzona.', { kind: 'ok' });
        go('scenes', scene.id);
      } },
    ],
  });
  // keep it available for the global quick action
  window.__ssScenes = { newSceneFlow };
}
window.__ssScenes = { newSceneFlow };

/* ============================ SCENE DETAIL ============================== */
function renderDetail(root, ctx, proj, id) {
  const scene = proj.scenes.find((s) => s.id === id);
  if (!scene) {
    root.innerHTML = `<div class="page"><div class="empty"><div class="empty__icon">${icon('warning')}</div><h3>Nie znaleziono sceny</h3><p>Mogła zostać usunięta.</p><div class="empty__actions"><a class="btn" href="#/scenes">Wróć do scen</a></div></div></div>`;
    return;
  }
  const comp = sceneCompleteness(proj, scene);
  const shots = proj.shots.filter((s) => s.sceneId === scene.id).sort((a, b) => a.number - b.number);
  const sceneAssets = proj.assets.filter((a) => (a.sceneIds || []).includes(scene.id));
  const tracks = proj.audio.tracks.filter((t) => t.sceneId === scene.id);
  const chars = (scene.characterIds || []).map((cid) => proj.characters.find((c) => c.id === cid)).filter(Boolean);
  const linkedBlock = proj.script.blocks.find((b) => b.sceneId === scene.id);

  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="row mb-sm" style="gap:8px">
        <a class="btn btn--sm btn--quiet" href="#/scenes">${icon('arrow-left')} Wszystkie sceny</a>
        <div class="subbar__spacer" style="flex:1"></div>
        <button class="btn btn--sm btn--ghost" type="button" data-d="export">${icon('download')} Eksport</button>
        <button class="btn btn--sm btn--ghost" type="button" data-d="delete">${icon('trash')} Usuń</button>
      </div>

      <div class="detailhead">
        <div class="detailhead__art">
          ${(scene.visualRef || scene.locationRef) ? html`<img src="${scene.visualRef || scene.locationRef}" alt="" />` : ''}
        </div>
        <div class="detailhead__body">
          <div class="detailhead__thumb">${scene.visualRef ? html`<img src="${scene.visualRef}" alt="" />` : icon('scenes')}</div>
          <div class="detailhead__main">
            <div class="detailhead__meta">
              <span class="mono">SCENA ${String(scene.number).padStart(2, '0')}</span>
              ${statusBadge(scene.status)}
              <span class="badge">${scene.interior}/{scene.timeOfDay}</span>
              <span class="badge">${fmtClock(scene.duration)}</span>
              ${comp.pct === 100 ? html`<span class="badge badge--ok">${icon('check')} Kompletna</span>` : html`<span class="badge badge--warn">${comp.pct}% kompletności</span>`}
            </div>
            <h1>${esc(scene.title)}</h1>
            <div class="detailhead__meta">${icon('location')} ${esc(scene.locationName)} · ${esc(actName(proj, scene.actId))}</div>
          </div>
          <div class="detailhead__actions">
            <button class="btn btn--sm" type="button" data-d="storyboard">${icon('storyboard')} Storyboard (${shots.length})</button>
            <button class="btn btn--sm" type="button" data-d="audio">${icon('audio')} Audio</button>
            <button class="btn btn--sm" type="button" data-d="script">${icon('script')} W scenariuszu</button>
          </div>
        </div>
      </div>

      <div class="scene-detail">
        <div class="stack">
          <div class="card">
            <div class="card__head"><h3>${icon('edit')} Opis akcji</h3><span class="spacer"></span><span class="badge">${String((scene.description || '').length)} znaków</span></div>
            <div class="card__body">
              <textarea class="textarea" data-field="description" rows="4" placeholder="Opis akcji, ujęcie po ujęciu…">${scene.description || ''}</textarea>
              <div class="fieldgrid mt">
                <div class="field span2"><label class="flabel">Logline sceny</label><input class="input" data-field="logline" value="${esc(scene.logline || '')}" placeholder="Jedno zdanie o scenie" /></div>
                <div class="field span2"><label class="flabel">Przebieg akcji / streszczenie</label><textarea class="textarea" data-field="synopsis" rows="2">${scene.synopsis || ''}</textarea></div>
                <div class="field span2"><label class="flabel">Beaty sceny</label>
                  <div class="tagbox" data-beats>${(scene.beats || []).map((b) => `<span class="chip">${esc(b)}<button type="button" data-rm-beat="${esc(b)}">${icon('x')}</button></span>`).join('')}<input type="text" data-beat-input placeholder="Dodaj beat i wciśnij Enter" /></div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('info')} Dane sceny</h3></div>
            <div class="card__body fieldgrid">
              <div class="field"><label class="flabel">Tytuł</label><input class="input" data-field="title" value="${esc(scene.title)}" /></div>
              <div class="field"><label class="flabel">Numer</label><input class="input" data-field="number" type="number" value="${scene.number}" min="1" /></div>
              <div class="field"><label class="flabel">Wnętrze / zewnętrze</label>
                <select class="select" data-field="interior">${['EXT', 'INT', 'INT/EXT'].map((o) => `<option value="${o}" ${scene.interior === o ? 'selected' : ''}>${o}</option>`).join('')}</select>
              </div>
              <div class="field"><label class="flabel">Pora dnia</label>
                <select class="select" data-field="timeOfDay">${['DZIEŃ', 'NOC', 'ŚWIT', 'ZMierzch', 'PORANEK', 'ZMIERZCH', 'WIECZÓR'].map((o) => `<option value="${o}" ${scene.timeOfDay === o ? 'selected' : ''}>${o}</option>`).join('')}</select>
              </div>
              <div class="field span2"><label class="flabel">Lokacja</label><input class="input" data-field="locationName" value="${esc(scene.locationName || '')}" /></div>
              <div class="field"><label class="flabel">Czas trwania (s)</label><input class="input" data-field="duration" type="number" value="${scene.duration}" min="0" /></div>
              <div class="field"><label class="flabel">Status realizacji</label>
                <select class="select" data-field="status">${STATUSES.map((s) => `<option value="${s}" ${scene.status === s ? 'selected' : ''}>${STATUS_META[s].pl}</option>`).join('')}</select>
              </div>
              <div class="field span2"><label class="flabel">Emocje</label>
                <div class="tagbox" data-emotions>${(scene.emotions || []).map((e) => `<span class="chip">${esc(e)}<button type="button" data-rm-emo="${esc(e)}">${icon('x')}</button></span>`).join('')}<input type="text" data-emo-input placeholder="Dodaj emocję…" /></div>
              </div>
              <div class="field span2"><label class="flabel">Ruch postaci</label><textarea class="textarea" data-field="movements" rows="2">${scene.movements || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Tagi</label>
                <div class="tagbox" data-tags>${(scene.tags || []).map((tg) => `<span class="chip">${esc(tg)}<button type="button" data-rm-tag="${esc(tg)}">${icon('x')}</button></span>`).join('')}<input type="text" data-tag-input placeholder="Dodaj tag…" /></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('layers')} Wymagania produkcyjne</h3><span class="spacer"></span><span class="badge">grafika · wideo · muzyka · sfx</span></div>
            <div class="card__body fieldgrid">
              <div class="field span2"><label class="flabel">Rekwizyty</label>
                <div class="tagbox" data-props>${(scene.props || []).map((p) => `<span class="chip">${esc(p)}<button type="button" data-rm-prop="${esc(p)}">${icon('x')}</button></span>`).join('')}<input type="text" data-prop-input placeholder="np. ciężarki do chleba / Enter" /></div>
              </div>
              <div class="field span2"><label class="flabel">Wymagane grafiki</label><textarea class="textarea" data-field="graphicsNeeds" rows="2" placeholder="Kadry, plany, ilustracje…">${scene.graphicsNeeds || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Wymagane wideo</label><textarea class="textarea" data-field="videoNeeds" rows="2">${scene.videoNeeds || ''}</textarea></div>
              <div class="field"><label class="flabel">Muzyka</label><input class="input" data-field="music" value="${esc(scene.music || '')}" /></div>
              <div class="field"><label class="flabel">Efekty dźwiękowe</label><input class="input" data-field="sfx" value="${esc(scene.sfx || '')}" /></div>
              <div class="field span2"><label class="flabel">Dialogi / wymagane nagrania</label><textarea class="textarea" data-field="dialogueNeeds" rows="2">${scene.dialogueNeeds || ''}</textarea></div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('comment')} Notatki reżyserskie i storyboardowe</h3></div>
            <div class="card__body fieldgrid">
              <div class="field span2"><label class="flabel">Reżyseria</label><textarea class="textarea" data-field="directorNotes" rows="3">${scene.directorNotes || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Storyboard</label><textarea class="textarea" data-field="storyboardNotes" rows="2">${scene.storyboardNotes || ''}</textarea></div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('storyboard')} Ujęcia w scenie</h3><span class="spacer"></span><button class="btn btn--sm btn--ghost" type="button" data-d="storyboard">${icon('external')} Otwórz storyboard</button></div>
            <div class="card__body">
              ${shots.length ? html`<div class="sb-board" style="padding:10px;border-radius:9px">${shots.map((sh) => html`
                <div class="shot" data-shot="${sh.id}" tabindex="0">
                  <div class="shot__frame">${sh.image ? html`<img src="${sh.image}" alt="" loading="lazy">` : `<div class="shot__frame--empty">${icon('image')}</div>`}<span class="shot__num">${sh.number}</span><span class="shot__dur">${sh.duration}s</span></div>
                  <div class="shot__body"><strong>${esc(sh.title)}</strong><span>${esc(sh.cameraPosition || '')}</span></div>
                </div>`)}</div>` : html`<div class="empty" style="padding:22px"><p class="small">Brak ujęć w tej scenie.</p><button class="btn btn--sm btn--primary" type="button" data-d="storyboard">${icon('plus')} Dodaj ujęcia</button></div>`}
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('image')} Materiały sceny</h3><span class="spacer"></span><span class="badge">${sceneAssets.length}</span></div>
            <div class="card__body">
              ${sceneAssets.length ? html`<div class="refgallery">${sceneAssets.map((a) => html`
                <figure class="refitem" data-asset="${a.id}" title="${esc(a.name)}">
                  ${a.kind === 'image' && a.src ? html`<img src="${a.src}" alt="${esc(a.name)}" loading="lazy">` : a.kind === 'video' ? (posterFor(a) ? html`<img src="${posterFor(a)}" alt="" loading="lazy" onerror="this.style.display='none'">` : html`<div style="display:grid;place-content:center;height:100%;color:var(--ink-faint)">${icon('film')}</div>`) : html`<div style="display:grid;place-content:center;height:100%;color:var(--ink-faint)">${icon(a.kind === 'audio' ? 'audio' : 'film')}</div>`}
                  <figcaption>${esc(a.name)}</figcaption>
                </figure>`)}</div>` : html`<p class="small muted">Brak przypisanych materiałów.</p>`}
              <div class="row mt-sm"><button class="btn btn--sm btn--ghost" type="button" data-d="media">${icon('plus')} Przypisz materiały z biblioteki</button></div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('audio')} Ścieżki audio sceny</h3><span class="spacer"></span><button class="btn btn--sm btn--ghost" type="button" data-d="audio">${icon('external')} Audio Studio</button></div>
            <div class="card__body card__body--flush">
              ${tracks.length ? html`<div>${tracks.map((tr) => html`
                <div class="track" data-track="${tr.id}" style="grid-template-columns:32px minmax(0,1fr) 120px 60px auto">
                  <button class="track__btn" type="button" data-play="${tr.id}">${icon('play')}</button>
                  <div class="track__main"><strong>${esc(tr.name)}</strong><span>${tr.cat} · ${tr.status}${tr.characterId ? ` · ${proj.characters.find((c) => c.id === tr.characterId)?.name || ''}` : ''}</span></div>
                  <div class="track__wave">${waveformHTML(tr.peaks, { accent: true })}</div>
                  <div class="track__dur">${fmtClock(tr.duration)}</div>
                  <div class="track__cat">${tr.status === 'missing' ? `<span class="badge badge--danger">brak</span>` : `<span class="badge badge--ok">gotowe</span>`}</div>
                </div>`)}</div>` : html`<p class="small muted" style="padding:14px">Brak ścieżek audio dla tej sceny.</p>`}
            </div>
          </div>
        </div>

        <div class="split__side">
          <div class="panel">
            <div class="panel__head">${icon('check')} Kompletność sceny<span class="spacer"></span><span class="mono">${comp.pct}%</span></div>
            <div class="panel__body">
              <div class="completeness">
                <div class="row" style="align-items:center;gap:14px">
                  <div class="completeness__ring" style="--p:${comp.pct}"><b>${comp.pct}<small>%</small></b></div>
                  <div class="stack stack--sm" style="flex:1">
                    <p class="small muted">${comp.done} z ${comp.total} elementów gotowych</p>
                    <div class="progress"><i style="width:${comp.pct}%"></i></div>
                  </div>
                </div>
                <div class="checklist">
                  ${comp.checks.map((c) => `<button class="checklist__row" type="button" data-check-mod="${c.mod}" data-ok="${c.ok}">
                    ${icon(c.ok ? 'check' : 'warning')}<span>${c.label}</span><em>${c.ok ? 'OK' : c.hint}</em></button>`).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('users')} Obsada sceny<span class="spacer"></span><button class="iconbtn iconbtn--sm" type="button" data-d="edit-cast" title="Zmień obsadę">${icon('edit')}</button></div>
            <div class="panel__body">
              ${chars.length ? html`<div class="stack stack--sm">${chars.map((c) => html`
                <button class="relrow" type="button" data-char="${c.id}">
                  ${c.portrait ? html`<span class="avatar"><img src="${c.portrait}" alt=""></span>` : html`<span class="avatar">${c.name[0]}</span>`}
                  <span class="relrow__meta"><strong>${esc(c.name)}</strong><span>${esc(c.role || '')}</span></span>
                  <span class="relrow__type">Profil ${icon('chevron-right')}</span>
                </button>`)}</div>` : html`<p class="small muted">Brak przypisanych postaci.</p>`}
              <button class="btn btn--sm btn--ghost mt-sm" type="button" data-d="edit-cast" style="width:100%">${icon('plus')} Edytuj obsadę</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('location')} Lokacja i referencje</div>
            <div class="panel__body">
              ${scene.locationRef ? html`<figure class="refitem refitem--board" data-img="${esc(scene.locationRef)}" style="margin:0 0 10px"><img src="${scene.locationRef}" alt="" loading="lazy"><figcaption>${esc(scene.locationName)}</figcaption></figure>` : ''}
              ${(scene.keyframes || []).length ? html`<div class="refgallery">${scene.keyframes.map((k) => html`<figure class="refitem" data-img="${esc(k)}"><img src="${k}" alt="" loading="lazy"></figure>`)}</div>` : ''}
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('link')} Powiązania</div>
            <div class="panel__body">
              <div class="rows">
                <div class="rowitem"><span class="rowitem__main"><strong>Scenariusz</strong><span>${linkedBlock ? 'Nagłówek powiązany z tekstem' : 'Brak nagłówka w scenariuszu'}</span></span><button class="btn btn--sm btn--quiet" type="button" data-d="script">${icon('script')}</button></div>
                <div class="rowitem"><span class="rowitem__main"><strong>Storyboard</strong><span>${shots.length} ujęć</span></span><button class="btn btn--sm btn--quiet" type="button" data-d="storyboard">${icon('storyboard')}</button></div>
                <div class="rowitem"><span class="rowitem__main"><strong>Audio</strong><span>${tracks.length} ścieżek</span></span><button class="btn btn--sm btn--quiet" type="button" data-d="audio">${icon('audio')}</button></div>
                <div class="rowitem"><span class="rowitem__main"><strong>Multimedia</strong><span>${sceneAssets.length} materiałów</span></span><button class="btn btn--sm btn--quiet" type="button" data-d="media">${icon('image')}</button></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  /* -------- field bindings -------- */
  const fieldPatches = {};
  $$('[data-field]', root).forEach((input) => {
    const field = input.dataset.field;
    const handler = debounce(() => {
      const val = input.type === 'number' ? Number(input.value) : input.value;
      if (field === 'number') {
        scene.number = Number(val) || scene.number;
        proj.scenes.sort((a, b) => a.number - b.number);
      } else scene[field] = val;
      scene.updatedAt = new Date().toISOString();
      touch('scenes');
      ctx.refresh();
      if (field === 'title' || field === 'number') {
        // update linked heading text
        if (linkedBlock) {
          const loc = (scene.locationName || '').toUpperCase();
          linkedBlock.text = `${scene.interior === 'INT' ? 'WN.' : 'ZEWN.'} ${loc}${scene.timeOfDay ? ` — ${scene.timeOfDay}` : ''}`;
        }
      }
      if (field === 'status') renderDetail(root, ctx, proj, id);
    }, 320);
    input.addEventListener('input', handler);
    input.addEventListener('change', handler);
  });

  // tag boxes (beats, emotions, props, tags)
  const TAG_FIELDS = [
    { box: 'data-beats', input: 'data-beat-input', field: 'beats', rm: 'data-rm-beat' },
    { box: 'data-emotions', input: 'data-emo-input', field: 'emotions', rm: 'data-rm-emo' },
    { box: 'data-props', input: 'data-prop-input', field: 'props', rm: 'data-rm-prop' },
    { box: 'data-tags', input: 'data-tag-input', field: 'tags', rm: 'data-rm-tag' },
  ];
  for (const cfg of TAG_FIELDS) {
    const box = $(`[${cfg.box}]`, root);
    const input = $(`[${cfg.input}]`, root);
    input?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      scene[cfg.field] = [...(scene[cfg.field] || []), v];
      touch('scenes');
      renderDetail(root, ctx, proj, id);
      setTimeout(() => $(`[${cfg.input}]`, root)?.focus(), 50);
    });
    $$(`[${cfg.rm}]`, box).forEach((btn) => btn.addEventListener('click', () => {
      const key = btn.getAttribute(cfg.rm);
      scene[cfg.field] = (scene[cfg.field] || []).filter((x) => x !== key);
      touch('scenes');
      renderDetail(root, ctx, proj, id);
    }));
  }

  /* -------- actions -------- */
  $$('[data-d]', root).forEach((btn) => btn.addEventListener('click', () => {
    const d = btn.dataset.d;
    if (d === 'storyboard') go('storyboard', scene.id);
    else if (d === 'audio') go('audio', scene.id);
    else if (d === 'media') go('media', null, null, { scene: scene.id });
    else if (d === 'script') go('script');
    else if (d === 'delete') removeDetailScene();
    else if (d === 'edit-cast') editCast();
    else if (d === 'export') exportDetail();
  }));

  async function removeDetailScene() {
    const ok = await confirmDialog({ title: 'Usunąć scenę?', message: `„${scene.title}” zostanie usunięta razem z ujęciami.`, confirmLabel: 'Usuń', danger: true });
    if (!ok) return;
    proj.scenes = proj.scenes.filter((s) => s.id !== scene.id);
    proj.shots = proj.shots.filter((s) => s.sceneId !== scene.id);
    proj.scenes.forEach((s, i) => { s.number = i + 1; });
    proj.timeline.order = proj.scenes.map((s) => s.id);
    touch('scenes');
    toast('Scena usunięta.', { kind: 'ok' });
    go('scenes');
  }

  function exportDetail() {
    contextMenu([
      { label: 'Karta sceny PDF', icon: 'download', onClick: () => {
        import('../export/exporters.js').then(({ exportPDF }) => exportPDF(sceneSheetBlocks(proj, scene), `${safeName(proj.title)}-scena-${scene.number}.pdf`, { title: `Scena ${scene.number}`, footer: proj.title, meta: 'Karta sceny' }).then(() => toast('PDF zapisany.', { kind: 'ok' })));
      } },
      { label: 'Karta sceny DOCX', icon: 'download', onClick: () => {
        import('../export/exporters.js').then(({ exportDOCX }) => { exportDOCX(sceneSheetBlocks(proj, scene), `${safeName(proj.title)}-scena-${scene.number}.docx`, { title: `Scena ${scene.number}`, footer: proj.title }); toast('DOCX zapisany.', { kind: 'ok' }); });
      } },
    ], { anchor: $('[data-d="export"]', root), align: 'end' });
  }

  function editCast() {
    const selected = new Set(scene.characterIds || []);
    const body = document.createElement('div');
    body.innerHTML = `<div class="chipselect">${proj.characters.map((c) => `<button class="chip" type="button" data-char="${c.id}" aria-pressed="${selected.has(c.id)}">${c.portrait ? `<img src="${c.portrait}" style="width:16px;height:16px;border-radius:50%;object-fit:cover">` : ''}${esc(c.name)}</button>`).join('') || '<p class="small muted">Brak postaci.</p>'}</div>`;
    body.querySelectorAll('[data-char]').forEach((chip) => chip.addEventListener('click', () => {
      const cid = chip.dataset.char;
      if (selected.has(cid)) selected.delete(cid);
      else selected.add(cid);
      chip.setAttribute('aria-pressed', String(selected.has(cid)));
    }));
    const m = openModal({
      title: 'Obsada sceny',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz obsadę', variant: 'primary', onClick: (h) => {
          scene.characterIds = Array.from(selected);
          touch('scenes');
          h.close();
          renderDetail(root, ctx, proj, id);
          toast('Obsada zaktualizowana.', { kind: 'ok' });
        } },
      ],
    });
  }

  $$('[data-check-mod]', root).forEach((el) => el.addEventListener('click', () => {
    const mod = el.dataset.checkMod;
    if (mod === 'storyboard') go('storyboard', scene.id);
    else if (mod === 'audio') go('audio', scene.id);
    else if (mod === 'media') go('media', null, null, { scene: scene.id });
    else toast('Uzupełnij dane bezpośrednio w tej karcie.', { timeout: 1600 });
  }));
  $$('[data-img]', root).forEach((el) => el.addEventListener('click', () => previewMedia({ src: el.dataset.img, title: scene.title })));
  $$('[data-asset]', root).forEach((el) => el.addEventListener('click', () => go('media', el.dataset.asset)));
  $$('[data-char]', root).forEach((el) => el.addEventListener('click', () => go('characters', el.dataset.char)));
  $$('[data-shot]', root).forEach((el) => el.addEventListener('click', () => go('storyboard', scene.id)));
  $$('[data-play]', root).forEach((btn) => btn.addEventListener('click', () => {
    const tr = tracks.find((x) => x.id === btn.dataset.play);
    if (!tr || !tr.src) {
      toast('Ta ścieżka nie ma jeszcze nagrania — dodaj plik w Audio Studio.', { kind: 'error' });
      return;
    }
    import('../core/audio.js').then(({ play }) => play({ id: tr.id, src: tr.src, title: tr.name, subtitle: 'Scena audio', duration: tr.duration, peaks: tr.peaks }));
  }));

  ctx.setSubbar(html`
    <a class="btn btn--sm btn--quiet" href="#/scenes">${icon('arrow-left')} Sceny</a>
    <div class="divider--v"></div>
    <span class="badge">#${scene.number}</span>
    <span class="badge">${fmtClock(scene.duration)}</span>
    <span class="badge">${shots.length} ujęć</span>
    <span class="badge">${tracks.length} ścieżek audio</span>
    <div class="subbar__spacer"></div>
    <button class="btn btn--sm btn--ghost" type="button" data-sb="copy">${icon('copy')} Kopiuj nazwę</button>
    <button class="btn btn--sm btn--ghost" type="button" data-sb="prev">${icon('chevron-left')}</button>
    <button class="btn btn--sm btn--ghost" type="button" data-sb="next">${icon('chevron-right')}</button>
  `);
  $('[data-sb="copy"]')?.addEventListener('click', async () => {
    const { copyText } = await import('../core/utils.js');
    await copyText(`${scene.number}. ${scene.title} — ${scene.interior} ${scene.locationName}`);
    toast('Nazwa sceny skopiowana.', { kind: 'ok', timeout: 1500 });
  });
  $('[data-sb="prev"]')?.addEventListener('click', () => {
    const sorted = [...proj.scenes].sort((a, b) => a.number - b.number);
    const i = sorted.findIndex((s) => s.id === scene.id);
    if (i > 0) go('scenes', sorted[i - 1].id);
  });
  $('[data-sb="next"]')?.addEventListener('click', () => {
    const sorted = [...proj.scenes].sort((a, b) => a.number - b.number);
    const i = sorted.findIndex((s) => s.id === scene.id);
    if (i >= 0 && i < sorted.length - 1) go('scenes', sorted[i + 1].id);
  });
}
