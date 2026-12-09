/* ==========================================================================
   STORY STUDIO — Notes (notatnik produkcyjny)
   Coloured, pinnable notes grouped by kind (idea / research / todo / decision
   / continuity / meeting), linked to scenes and characters, with a pinboard
   view, search and checklists inside notes.
   ========================================================================== */
import { $, $$, esc, html, icon, uid, fmtRelative, fmtDateTime, debounce, matches, plural } from '../core/utils.js';
import { current, touch, logActivity } from '../core/store.js';
import { toast, confirmDialog, openModal, contextMenu, readForm } from '../core/ui.js';
import { go } from '../core/nav.js';
import { safeName } from '../export/exporters.js';

const KINDS = {
  idea: { label: 'Pomysł', icon: 'bulb', color: '#e6c15a' },
  research: { label: 'Research', icon: 'search', color: '#7fb8d8' },
  todo: { label: 'Do zrobienia', icon: 'check', color: '#9fd3a1' },
  production: { label: 'Produkcja', icon: 'archive', color: '#e0a06c' },
  director: { label: 'Reżyseria', icon: 'film', color: '#c9a0e0' },
  continuity: { label: 'Ciągłość', icon: 'link', color: '#9fd8cf' },
};
// mapping of legacy/imported note kinds onto the boards
const KIND_ALIASES = { decision: 'director', meeting: 'production' };

let filterKind = 'all';
let query = '';
let pinnedOnly = false;
let layout = 'columns';

export function render(root, ctx) {
  const proj = current();
  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">NOTATKI PRODUKCYJNE</span><span class="badge">${proj.notes.length} notatek</span></div>
          <h1>Notatki</h1>
          <p class="pagehead__sub">Pomysły, research, decyzje, ciągłość i zadania — z powiązaniem do scen i postaci.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-n="export">${icon('download')}<span>Eksport</span></button>
          <div class="seg">
            <button type="button" data-layout="columns" aria-pressed="${layout === 'columns'}" title="Kolumny">${icon('columns')}</button>
            <button type="button" data-layout="pin" aria-pressed="${layout === 'pin'}" title="Tablica">${icon('kanban')}</button>
          </div>
          <button class="btn btn--primary" type="button" data-n="new">${icon('plus')}<span>Nowa notatka</span></button>
        </div>
      </div>

      <div class="filterbar">
        <div class="searchbox" style="flex:1 1 240px;max-width:320px">${icon('search')}<input type="search" placeholder="Szukaj w notatkach…" value="${esc(query)}" data-n="q" aria-label="Szukaj notatek" /></div>
        <div class="seg seg--wrap">
          <button type="button" data-kind="all" aria-pressed="${filterKind === 'all'}">Wszystko</button>
          ${Object.entries(KINDS).map(([k, v]) => `<button type="button" data-kind="${k}" aria-pressed="${filterKind === k}" title="${v.label}">${icon(v.icon)}<span>${v.label}</span></button>`).join('')}
        </div>
        <button class="btn btn--sm btn--ghost" type="button" data-n="pinned" aria-pressed="${pinnedOnly}">${icon('star')} Przypięte</button>
      </div>

      <div data-n="board"></div>
    </div>
  `;

  const board = $('[data-n="board"]', root);

  function list() {
    let items = [...proj.notes];
    if (filterKind !== 'all') items = items.filter((n) => (KIND_ALIASES[n.kind] || n.kind) === filterKind);
    if (pinnedOnly) items = items.filter((n) => n.pinned);
    if (query) items = items.filter((n) => matches([n.title, n.text || n.body, (n.tags || []).join(' ')].join(' '), query));
    items.sort((a, b) => (b.pinned - a.pinned) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    return items;
  }

  function renderBoard() {
    const items = list();
    if (!items.length) {
      board.innerHTML = `<div class="empty"><div class="empty__icon">${icon('note')}</div><h3>Brak notatek</h3><p>Zapisz pierwszy pomysł lub listę zadań.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-n="new">${icon('plus')} Nowa notatka</button></div></div>`;
      $('[data-n="new"]', board)?.addEventListener('click', () => newNoteFlow());
      return;
    }
    if (layout === 'pin' || query || filterKind !== 'all') {
      board.innerHTML = `<div class="pinboard">${items.map((n) => noteCard(n)).join('')}</div>`;
    } else {
      // columns by kind
      board.innerHTML = `<div class="notecols">${Object.entries(KINDS).map(([k, meta]) => {
        const col = items.filter((n) => (KIND_ALIASES[n.kind] || n.kind) === k);
        return html`<div class="notecol">
          <div class="notecol__head" style="--kind:${meta.color}">${icon(meta.icon)} ${meta.label}<span class="badge badge--sm">${col.length}</span><span class="spacer"></span><button class="iconbtn iconbtn--sm" type="button" data-newkind="${k}" title="Dodaj">${icon('plus')}</button></div>
          <div class="notecol__body">${col.map((n) => noteCard(n)).join('') || `<p class="small faint" style="padding:10px">Brak notatek.</p>`}</div>
        </div>`;
      }).join('')}</div>`;
    }
    wire();
  }

  function noteCard(n) {
    const meta = KINDS[KIND_ALIASES[n.kind] || n.kind] || KINDS.idea;
    const scene = proj.scenes.find((s) => s.id === n.sceneId);
    const chars = (n.characterIds || []).map((id) => proj.characters.find((c) => c.id === id)).filter(Boolean);
    const done = (n.checklist || []).filter((c) => c.done).length;
    return html`
      <article class="notecard notecard--${n.kind}" data-note="${n.id}" style="--kind:${meta.color}" tabindex="0">
        <div class="notecard__top">
          <span class="notecard__kind">${icon(meta.icon)} ${meta.label}</span>
          <span class="subbar__spacer" style="flex:1"></span>
          ${n.pinned ? html`<button class="iconbtn iconbtn--xs is-active" type="button" data-pin="${n.id}" title="Odepnij">${icon('star')}</button>` : html`<button class="iconbtn iconbtn--xs" type="button" data-pin="${n.id}" title="Przypnij">${icon('star')}</button>`}
          <button class="iconbtn iconbtn--xs" type="button" data-nmenu="${n.id}" aria-label="Więcej">${icon('more')}</button>
        </div>
        <h3 class="notecard__title">${esc(n.title || 'Bez tytułu')}</h3>
        <p class="notecard__text">${esc(n.text || n.body || '').replace(/\n/g, '<br>')}</p>
        ${(n.checklist || []).length ? html`<div class="notecard__check">
          <span class="tiny faint">${done}/${n.checklist.length}</span>
          ${n.checklist.slice(0, 4).map((c, i) => html`<button class="checkrow ${c.done ? 'is-done' : ''}" type="button" data-check="${n.id}:${i}">${icon(c.done ? 'check' : 'square')} <span>${esc(c.text)}</span></button>`).join('')}
        </div>` : ''}
        ${(scene || chars.length) ? html`<div class="notecard__links">
          ${scene ? html`<button class="linkbtn" type="button" data-goscene="${scene.id}">${icon('scenes')} #${scene.number}</button>` : ''}
          ${chars.map((c) => html`<button class="linkbtn" type="button" data-gochar="${c.id}">${icon('user')} ${esc(c.name)}</button>`).join('')}
        </div>` : ''}
        <div class="notecard__foot">
          <span class="tiny faint">${fmtRelative(n.updatedAt)}</span>
          <span class="subbar__spacer" style="flex:1"></span>
          ${(n.tags || []).slice(0, 2).map((t) => `<span class="chip chip--xs">${esc(t)}</span>`).join('')}
        </div>
      </article>`;
  }

  function wire() {
    $$('[data-note]', board).forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-pin],[data-nmenu],[data-check],[data-goscene],[data-gochar]')) return;
      editNote(proj.notes.find((x) => x.id === el.dataset.note));
    }));
    $$('[data-pin]', board).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const n = proj.notes.find((x) => x.id === b.dataset.pin);
      n.pinned = !n.pinned;
      touch('notes');
      renderBoard();
    }));
    $$('[data-check]', board).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const [id, idx] = b.dataset.check.split(':');
      const n = proj.notes.find((x) => x.id === id);
      const item = n.checklist[Number(idx)];
      item.done = !item.done;
      touch('notes');
      renderBoard();
    }));
    $$('[data-nmenu]', board).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const n = proj.notes.find((x) => x.id === b.dataset.nmenu);
      contextMenu([
        { label: 'Edytuj', icon: 'edit', onClick: () => editNote(n) },
        { label: n.pinned ? 'Odepnij' : 'Przypnij', icon: 'star', onClick: () => { n.pinned = !n.pinned; touch('notes'); renderBoard(); } },
        { label: 'Zmień typ…', icon: 'layers', onClick: () => contextMenu(Object.entries(KINDS).map(([k, v]) => ({ label: v.label, checked: n.kind === k, onClick: () => { n.kind = k; touch('notes'); renderBoard(); } })), { anchor: b, align: 'end' }) },
        { label: 'Duplikuj', icon: 'copy', onClick: () => { proj.notes.unshift({ ...JSON.parse(JSON.stringify(n)), id: uid('note'), title: `${n.title} (kopia)`, updatedAt: new Date().toISOString() }); touch('notes'); renderBoard(); } },
        null,
        { label: 'Usuń notatkę', icon: 'trash', danger: true, onClick: async () => {
          const ok = await confirmDialog({ title: 'Usunąć notatkę?', message: n.title, confirmLabel: 'Usuń', danger: true });
          if (!ok) return;
          proj.notes = proj.notes.filter((x) => x.id !== n.id);
          touch('notes');
          renderBoard();
        } },
      ], { anchor: b, align: 'end' });
    }));
    $$('[data-goscene]', board).forEach((b) => b.addEventListener('click', () => go('scenes', b.dataset.goscene)));
    $$('[data-gochar]', board).forEach((b) => b.addEventListener('click', () => go('characters', b.dataset.gochar)));
    $$('[data-newkind]', board).forEach((b) => b.addEventListener('click', () => newNoteFlow({ kind: b.dataset.newkind })));
  }

  /* ------------------------------------------------------------- new/edit -- */
  function newNoteFlow(prefill = {}) {
    editNote({
      id: uid('note'), title: '', text: '', body: '', kind: prefill.kind || 'idea', pinned: false,
      tags: [], sceneId: null, characterIds: [], checklist: [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }, true);
  }

  function editNote(n, isNew = false) {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field span2"><label class="flabel">Tytuł</label><input class="input" name="title" value="${esc(n.title)}" placeholder="np. Motyw tramwaju jako metafora" autofocus></div>
        <div class="field"><label class="flabel">Typ</label><select class="select" name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${n.kind === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Przypnij</label><label class="switch"><input type="checkbox" name="pinned" ${n.pinned ? 'checked' : ''}><span></span></label></div>
        <div class="field span2"><label class="flabel">Treść</label><textarea class="textarea" name="text" rows="6" placeholder="Zapisuj pomysły, cytaty z researchu, decyzje produkcyjne…">${n.text || n.body || ''}</textarea></div>
        <div class="field span2"><label class="flabel">Tagi (po przecinku)</label><input class="input" name="tags" value="${esc((n.tags || []).join(', '))}"></div>
        <div class="field span2"><label class="flabel">Scena</label><select class="select" name="sceneId"><option value="">— brak —</option>${proj.scenes.map((s) => `<option value="${s.id}" ${n.sceneId === s.id ? 'selected' : ''}>#${s.number} ${esc(s.title)}</option>`).join('')}</select></div>
        <div class="field span2"><label class="flabel">Postacie</label>
          <div class="chipselect" data-nchars>${proj.characters.map((c) => `<button class="chip" type="button" data-nchar="${c.id}" aria-pressed="${(n.characterIds || []).includes(c.id)}">${esc(c.name)}</button>`).join('')}</div>
        </div>
        <div class="field span2"><label class="flabel">Checklista (jedna pozycja na linię)</label><textarea class="textarea" name="checklist" rows="3" placeholder="Zebrać zdjęcia lokacji&#10;Skontaktować się z muzeum">${(n.checklist || []).map((c) => c.text).join('\n')}</textarea></div>
      </div>
    `;
    const selChars = new Set(n.characterIds || []);
    $$('[data-nchar]', body).forEach((chip) => chip.addEventListener('click', () => {
      const id = chip.dataset.nchar;
      if (selChars.has(id)) selChars.delete(id); else selChars.add(id);
      chip.setAttribute('aria-pressed', String(selChars.has(id)));
    }));
    openModal({
      title: isNew ? 'Nowa notatka' : 'Notatka',
      subtitle: isNew ? 'Notatka trafi do tablicy projektu.' : fmtDateTime(n.updatedAt),
      size: 'lg',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: isNew ? 'Dodaj notatkę' : 'Zapisz', variant: 'primary', icon: isNew ? 'plus' : 'save', onClick: (h) => {
          const v = readForm(body);
          if (!v.title.trim() && !v.text.trim()) { toast('Wpisz tytuł lub treść notatki.', { kind: 'error' }); return; }
          const oldChecks = n.checklist || [];
          const checklist = v.checklist.split('\n').map((x) => x.trim()).filter(Boolean).map((text, i) => ({ text, done: oldChecks[i]?.text === text ? !!oldChecks[i].done : false }));
          Object.assign(n, {
            title: v.title || 'Bez tytułu', kind: v.kind, pinned: v.pinned === true,
            text: v.text, body: v.text, tags: v.tags.split(',').map((x) => x.trim()).filter(Boolean),
            sceneId: v.sceneId || null, characterIds: Array.from(selChars), checklist,
            updatedAt: new Date().toISOString(),
          });
          if (isNew) {
            proj.notes.unshift(n);
            logActivity({ kind: 'note', icon: 'note', text: `Dodano notatkę „${n.title}”` });
          }
          touch('notes');
          h.close();
          renderBoard();
          toast(isNew ? 'Notatka dodana.' : 'Notatka zapisana.', { kind: 'ok' });
        } },
      ],
    });
    // readForm returns checkbox values as 'on'
  }

  /* ------------------------------------------------------------- wiring ---- */
  $('[data-n="q"]', root).addEventListener('input', debounce((e) => { query = e.target.value; renderBoard(); }, 160));
  $('[data-n="new"]', root).addEventListener('click', () => newNoteFlow());
  $('[data-n="pinned"]', root).addEventListener('click', (e) => {
    pinnedOnly = !pinnedOnly;
    e.currentTarget.setAttribute('aria-pressed', String(pinnedOnly));
    renderBoard();
  });
  $$('[data-kind]', root).forEach((b) => b.addEventListener('click', () => {
    filterKind = b.dataset.kind;
    $$('[data-kind]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderBoard();
  }));
  $$('[data-layout]', root).forEach((b) => b.addEventListener('click', () => {
    layout = b.dataset.layout;
    $$('[data-layout]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderBoard();
  }));
  $('[data-n="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Wszystkie notatki (TXT)', icon: 'download', onClick: () => {
        const txt = proj.notes.map((n) => `### ${n.title} [${(KINDS[n.kind] || KINDS.idea).label}]\n${n.text || n.body || ''}${(n.tags || []).length ? `\nTagi: ${n.tags.join(', ')}` : ''}\n`).join('\n');
        import('../core/utils.js').then(({ download: dl }) => { dl(`${safeName(proj.title)}-notatki.txt`, txt, 'text/plain;charset=utf-8'); toast('Notatki zapisane.', { kind: 'ok' }); });
      } },
      { label: 'Notatki (Markdown)', icon: 'download', onClick: () => {
        const md = proj.notes.map((n) => `## ${n.title}\n\n*${(KINDS[n.kind] || KINDS.idea).label} · ${fmtDateTime(n.updatedAt)}*\n\n${n.text || n.body || ''}\n\n${(n.checklist || []).map((c) => `- [${c.done ? 'x' : ' '}] ${c.text}`).join('\n')}\n`).join('\n---\n\n');
        import('../core/utils.js').then(({ download: dl }) => { dl(`${safeName(proj.title)}-notatki.md`, md, 'text/markdown;charset=utf-8'); toast('Markdown zapisany.', { kind: 'ok' }); });
      } },
      { label: 'Notatki (PDF)', icon: 'download', onClick: () => {
        const blocks = [{ type: 'title', text: 'Notatki produkcyjne' }, { type: 'subtitle', text: proj.title }, { type: 'rule' }];
        for (const n of proj.notes) {
          blocks.push({ type: 'heading2', text: n.title });
          blocks.push({ type: 'caption', text: `${(KINDS[n.kind] || KINDS.idea).label} · ${fmtDateTime(n.updatedAt)}` });
          blocks.push({ type: 'action', text: n.text || n.body || '' });
          if ((n.checklist || []).length) blocks.push({ type: 'list', items: n.checklist.map((c) => `${c.done ? '☑' : '☐'} ${c.text}`) });
          blocks.push({ type: 'rule' });
        }
        import('../export/exporters.js').then(({ exportPDF }) => exportPDF(blocks, `${safeName(proj.title)}-notatki.pdf`, { title: 'Notatki', footer: proj.title, meta: 'STORY STUDIO' }).then(() => toast('PDF zapisany.', { kind: 'ok' })));
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });

  ctx.setSubbar(html`
    <span class="badge">${proj.notes.length} notatek</span>
    <span class="badge">${proj.notes.filter((n) => n.pinned).length} przypiętych</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Notatki są powiązane ze scenami i postaciami — kliknij powiązanie, aby przejść.</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/script">${icon('script')} Scenariusz</a>
    <a class="btn btn--sm btn--quiet" href="#/settings">${icon('settings')} Kopie zapasowe</a>
  `);

  renderBoard();
}
