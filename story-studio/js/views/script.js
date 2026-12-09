/* ==========================================================================
   STORY STUDIO — Screenplay editor (the core module)
   Two modes: professional screenplay (INT./EXT. headings, action, character,
   parenthetical, dialogue, transitions) and a plain creative prose editor.
   Block-based contenteditable (no single-textarea limits), inline formatting
   (Ctrl+B/I/U), slash commands, scene jump, comments, revision flags,
   autosave, versions/history, author notes, page count, print-ready export.
   ========================================================================== */
import { $, $$, esc, html, icon, debounce, clamp, fmtRelative, fmtDateTime, fmtClock, uid, download } from '../core/utils.js';
import { current, touch, flushSave, snapshotVersion, restoreVersion, logActivity, readPrefs, writePrefs } from '../core/store.js';
import { toast, openModal, confirmDialog, contextMenu, openInspector, closeInspector, readForm, promptDialog } from '../core/ui.js';
import { t } from '../i18n.js';
import { scriptBlocks, exportPDF, openPDFTab, exportDOCX, safeName } from '../export/exporters.js';
import { toText, toMarkdown } from '../export/exporters.js';

const BLOCK_TYPES = {
  scene_heading: { label: 'Nagłówek sceny', hint: 'scena', icon: 'scenes', key: 'Ctrl+1' },
  action: { label: 'Opis akcji', hint: 'akcja', icon: 'edit', key: 'Ctrl+2' },
  character: { label: 'Postać', hint: 'postać', icon: 'user', key: 'Ctrl+3' },
  parenthetical: { label: 'Didaskalia', hint: 'didaskalia', icon: 'comment', key: 'Ctrl+4' },
  dialogue: { label: 'Dialog', hint: 'dialog', icon: 'comment', key: 'Ctrl+5' },
  transition: { label: 'Przejście', hint: 'przejście', icon: 'chevron-right', key: 'Ctrl+6' },
  act: { label: 'Akt', hint: 'akt', icon: 'layers' },
  chapter: { label: 'Odcinek / rozdział', hint: 'rozdział', icon: 'script' },
  sequence: { label: 'Sekwencja', hint: 'sekwencja', icon: 'list' },
  note: { label: 'Notatka autora', hint: 'notatka', icon: 'note' },
  title: { label: 'Tytuł', hint: 'tytuł', icon: 'logo' },
  center: { label: 'Linia centralna', hint: 'center', icon: 'columns' },
};
// parenthetical + dialogue type aliases used across the app
const CANON = { action: 'action', character: 'character', parenthetical: 'parenthetical', dialogue: 'dialogue', transition: 'transition', scene_heading: 'scene_heading' };

export function render(root, ctx) {
  const proj = current();
  const prefs = readPrefs();
  const state = {
    view: prefs.scriptView || 'screenplay',
    sheet: prefs.scriptSheet || 'dark',
    zoom: clamp(Number(proj.script.settings?.zoom) || 100, 80, 150),
    selectedId: null,
    filtering: null,
    blockId: null,
    focusMode: false,
    sidebar: true,
  };

  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="script-shell" style="min-height:calc(100vh - var(--subbar-h) - var(--topbar-h))">
      <aside class="script-side" data-side>
        <div class="script-side__group">
          <div class="script-side__label">${icon('folder')} Struktura</div>
          <div data-toc></div>
        </div>
        <div class="script-side__group">
          <div class="script-side__label">${icon('versions')} Wersje</div>
          <div data-versions></div>
        </div>
        <div class="script-side__group">
          <div class="script-side__label">${icon('note')} Notatki autora</div>
          <button class="tocitem" type="button" data-act="new-note">${icon('plus')}<span>Dodaj notatkę</span></button>
          <div data-anotes></div>
        </div>
      </aside>
      <section class="script-main" data-main>
        <div class="script-toolbar" data-toolbar>
          <div class="seg" role="group" aria-label="Tryb edytora">
            <button type="button" data-mode="screenplay" aria-pressed="${state.view === 'screenplay'}">${icon('script')}<span>Scenariusz</span></button>
            <button type="button" data-mode="prose" aria-pressed="${state.view === 'prose'}">${icon('edit')}<span>Proza</span></button>
          </div>
          <div class="divider--v"></div>
          <select class="select input--sm" data-block-type style="width:auto" aria-label="Styl akapitu">
            ${Object.entries(BLOCK_TYPES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}
          </select>
          <div class="seg" role="group" aria-label="Formatowanie tekstu">
            <button type="button" data-fmt="bold" title="Pogrubienie (Ctrl+B)"><b style="font-size:12px">B</b></button>
            <button type="button" data-fmt="italic" title="Kursywa (Ctrl+I)"><i style="font-size:13px">I</i></button>
            <button type="button" data-fmt="underline" title="Podkreślenie (Ctrl+U)"><u style="font-size:12px">U</u></button>
          </div>
          <div class="divider--v"></div>
          <button class="btn btn--sm btn--ghost" type="button" data-act="comment" title="Komentarz do zaznaczenia">${icon('comment')}<span>Komentarz</span></button>
          <button class="btn btn--sm btn--ghost" type="button" data-act="flag" title="Oznacz do poprawy">${icon('flag')}<span>Do poprawy</span></button>
          <div class="subbar__spacer" style="flex:1"></div>
          <div class="seg" role="group" aria-label="Arkusz">
            <button type="button" data-sheet="dark" aria-pressed="${state.sheet === 'dark'}" title="Arkusz ciemny">${icon('moon')}</button>
            <button type="button" data-sheet="paper" aria-pressed="${state.sheet === 'paper'}" title="Arkusz papierowy">${icon('sun')}</button>
          </div>
          <div class="zoombar">
            <button class="iconbtn iconbtn--sm" type="button" data-act="zoom-out" aria-label="Pomniejsz">${icon('zoom-out')}</button>
            <span data-zoomlabel>${state.zoom}%</span>
            <button class="iconbtn iconbtn--sm" type="button" data-act="zoom-in" aria-label="Powiększ">${icon('zoom-in')}</button>
          </div>
          <button class="btn btn--sm btn--ghost" type="button" data-act="versions" title="Historia wersji">${icon('versions')}<span>Wersje</span></button>
          <button class="btn btn--sm btn--ghost" type="button" data-act="export" title="Eksport">${icon('download')}<span>Eksport</span></button>
          <button class="btn btn--sm btn--primary" type="button" data-act="save-version">${icon('save')}<span>Zapisz wersję</span></button>
        </div>
        <div class="script-wrap" data-wrap>
          <div class="script-sheet ${state.sheet === 'paper' ? 'script-sheet--paper' : ''} ${state.view === 'prose' ? 'script-prose-wrap' : ''}" data-sheet data-mode="${state.view}">
            <div class="script-title">
              <h1 contenteditable="true" data-title spellcheck="false">${esc(proj.title)}</h1>
              <p contenteditable="true" data-subtitle spellcheck="false">${esc(proj.subtitle || '— uzupełnij podtytuł —')}</p>
            </div>
            <div class="script-body" data-body spellcheck="${prefs.spellcheck ? 'true' : 'false'}"></div>
          </div>
        </div>
        <div class="script-stats" data-stats></div>
        <div data-slash></div>
      </section>
    </div>
  `;

  const body = $('[data-body]', root);
  const sheet = $('[data-sheet]', root);
  const statsEl = $('[data-stats]', root);
  const tocEl = $('[data-toc]', root);
  const versionsEl = $('[data-versions]', root);
  const anotesEl = $('[data-anotes]', root);
  const slashHost = $('[data-slash]', root);

  /* ---------------------------------------------------------------- render -- */
  function visibleBlocks() {
    const blocks = proj.script.blocks;
    if (!state.filtering) return blocks;
    return blocks.filter((b) => state.filtering(b));
  }

  let sceneCounter = 0;

  function blockHTML(b, idx) {
    const type = b.type === 'title' || b.type === 'center' ? b.type : (CANON[b.type] || b.type);
    const sceneLinked = b.sceneId ? proj.scenes.find((s) => s.id === b.sceneId) : null;
    let numAttr = '';
    if (b.type === 'scene_heading') {
      sceneCounter += 1;
      numAttr = `data-num="${sceneLinked ? `${sceneLinked.number}.` : String(sceneCounter)}"`;
    }
    const comments = (proj.script.notes || []).filter((n) => n.blockId === b.id && !n.resolved);
    const flagged = !!b.flagged;
    const mark = !!b.mark;
    return `<div class="blk blk--${type}${flagged ? ' is-flagged' : ''}${mark ? ' blk--mark' : ''}" data-id="${b.id}" data-type="${b.type}"
        ${numAttr} ${flagged ? 'data-flagged="true"' : ''} contenteditable="true" role="textbox" aria-label="${BLOCK_TYPES[b.type]?.label || 'akapit'}"
        >${b.text || ''}</div>
        ${comments.length ? `<div class="blk-comments" data-comments="${b.id}" style="display:flex;gap:6px;flex-wrap:wrap;padding:0 0 8px 0">${comments.map((c) => `<button class="chip chip--sm" type="button" data-comment="${c.id}">${icon('comment')}${esc(c.text ? c.text.slice(0, 40) : 'komentarz')}</button>`).join('')}</div>` : ''}`;
  }

  function renderBody() {
    sceneCounter = 0;
    body.innerHTML = visibleBlocks().map(blockHTML).join('');
    body.dataset.count = String(proj.script.blocks.length);
    // autofocus empty documents
    if (!proj.script.blocks.length) {
      body.innerHTML = `<div class="blk blk--scene_heading" data-id="${uid('blk')}" data-type="scene_heading" contenteditable="true" data-empty="true" data-num="1"></div>`;
    }
    renderToc();
    updateStats();
  }

  function renderToc() {
    const structure = [];
    proj.script.blocks.forEach((b) => {
      if (b.type === 'act') structure.push({ kind: 'act', block: b, text: b.text });
      else if (b.type === 'chapter') structure.push({ kind: 'chapter', block: b, text: b.text });
      else if (b.type === 'sequence') structure.push({ kind: 'sequence', block: b, text: b.text });
      else if (b.type === 'scene_heading') {
        const linked = b.sceneId ? proj.scenes.find((s) => s.id === b.sceneId) : null;
        structure.push({ kind: 'scene', block: b, text: (b.text || linked?.title || 'Scena').replace(/^(WN\.|ZEWN\.)\s*/i, ''), scene: linked });
      }
    });
    tocEl.innerHTML = structure.length
      ? structure.map((it) => {
          const lvl = it.kind === 'act' ? 1 : it.kind === 'chapter' ? 2 : it.kind === 'sequence' ? 3 : 3;
          return `<button class="tocitem tocitem--lvl${lvl}" type="button" data-goto="${it.block.id}">
            ${icon(it.kind === 'act' ? 'layers' : it.kind === 'chapter' ? 'script' : it.kind === 'sequence' ? 'list' : 'scenes')}
            <span>${esc(it.text === '— uzupełnij podtytuł —' ? 'Bez nazwy' : it.text)}</span>
            ${it.scene ? `<span class="n">${it.scene.number}</span>` : ''}
          </button>`;
        }).join('')
      : `<p class="small faint" style="padding:4px 6px">Brak struktury — dodaj akt lub nagłówek sceny.</p>`;
    $$('[data-goto]', tocEl).forEach((el) => el.addEventListener('click', () => gotoBlock(el.dataset.goto)));
  }

  function gotoBlock(id) {
    const el = $(`.blk[data-id="${id}"]`, body);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus();
    flashBlock(el);
  }

  function flashBlock(el) {
    el.style.transition = 'background 300ms';
    el.style.background = 'var(--accent-soft)';
    setTimeout(() => { el.style.background = ''; }, 900);
  }

  function updateStats() {
    const blocks = proj.script.blocks;
    const scenes = blocks.filter((b) => b.type === 'scene_heading').length;
    const words = blocks.reduce((n, b) => n + String(b.text || '').trim().split(/\s+/).filter(Boolean).length, 0);
    const chars = blocks.reduce((n, b) => n + String(b.text || '').length, 0);
    const pages = estimatePages();
    const unresolved = (proj.script.notes || []).filter((n) => !n.resolved).length;
    const flagged = blocks.filter((b) => b.flagged).length;
    statsEl.innerHTML = html`
      <span><strong>${words}</strong> słów</span>
      <span class="sep"></span>
      <span><strong>${chars}</strong> znaków</span>
      <span class="sep"></span>
      <span><strong>${pages}</strong> ${pages === 1 ? 'strona' : 'stron'}</span>
      <span class="sep"></span>
      <span><strong>${scenes}</strong> scen w tekście</span>
      <span class="sep"></span>
      <span class="badge ${unresolved ? 'badge--warn' : 'badge--ok'}">${icon('comment')} ${unresolved} nierozwiązanych</span>
      <span class="badge ${flagged ? 'badge--danger' : ''}">${icon('flag')} ${flagged} do poprawy</span>
      <span class="subbar__spacer" style="flex:1"></span>
      <span class="faint">Autozapis aktywny · ${fmtRelative(proj.script.updatedAt || Date.now())}</span>
    `;
  }

  function estimatePages() {
    if (state.view === 'prose') {
      const words = proj.script.blocks.reduce((n, b) => n + String(b.text || '').trim().split(/\s+/).filter(Boolean).length, 0);
      return Math.max(1, Math.ceil(words / 480));
    }
    // screenplay: 55 lines per page, each block ~ lines
    let lines = 0;
    for (const b of proj.script.blocks) {
      const len = String(b.text || '').length;
      if (b.type === 'scene_heading' || b.type === 'transition') lines += 2.2;
      else if (b.type === 'character') lines += 1.2;
      else if (b.type === 'dialogue') lines += Math.max(1, Math.ceil(len / 62)) + 0.6;
      else if (b.type === 'parenthetical') lines += Math.max(1, Math.ceil(len / 58));
      else if (b.type === 'act' || b.type === 'chapter') lines += 3.4;
      else lines += Math.max(1, Math.ceil(len / 86)) * 1.05 + 0.4;
    }
    return Math.max(1, Math.ceil(lines / 55));
  }

  /* --------------------------------------------------------------- editing -- */
  function findBlock(id) {
    return proj.script.blocks.find((b) => b.id === id);
  }

  function syncBlockText(el) {
    const block = findBlock(el.dataset.id);
    if (!block) return;
    const text = el.innerText.replace(/\n+$/, '');
    if (block.text !== text) {
      block.text = text;
      proj.script.updatedAt = new Date().toISOString();
      touch('script');
      updateStats();
      // detect slash
    }
  }

  const scheduleSync = debounce((el) => syncBlockText(el), 180);

  body.addEventListener('input', (e) => {
    const el = e.target.closest('.blk');
    if (!el) return;
    el.dataset.empty = el.innerText.trim() ? 'false' : 'true';
    scheduleSync(el);
    handleSlash(el, e);
  });

  body.addEventListener('focusin', (e) => {
    const el = e.target.closest('.blk');
    if (!el) return;
    state.blockId = el.dataset.id;
    state.selectedId = el.dataset.id;
    const sel = $('[data-block-type]', root);
    if (sel) sel.value = findBlock(el.dataset.id)?.type || 'action';
  });

  body.addEventListener('paste', (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text.replace(/\r/g, ''));
  });

  body.addEventListener('keydown', (e) => {
    const el = e.target.closest('.blk');
    if (!el) return;
    if (e.key === 'Enter') {
      if (e.shiftKey) return; // soft line break
      e.preventDefault();
      const block = findBlock(el.dataset.id);
      if (!block) return;
      const nextType = nextBlockType(block.type, el.innerText.trim());
      const nextId = createBlockAfter(block.id, nextType, '');
      renderBody();
      const next = $(`.blk[data-id="${nextId}"]`, body);
      next?.focus();
    } else if (e.key === 'Backspace' && !el.innerText.trim()) {
      const block = findBlock(el.dataset.id);
      if (!block) return;
      const blocks = proj.script.blocks;
      if (blocks.length <= 1) return;
      e.preventDefault();
      const idx = blocks.findIndex((b) => b.id === block.id);
      const prev = blocks[idx - 1];
      const prevType = prev ? prev.type : 'action';
      blocks.splice(idx, 1);
      touch('script');
      renderBody();
      const target = prev ? $(`.blk[data-id="${prev.id}"]`, body) : null;
      if (target) {
        target.focus();
        placeCaretEnd(target);
      } else {
        // ensure at least one block
        if (!proj.script.blocks.length) createBlockAfter(null, 'action', '');
        renderBody();
      }
    } else if (e.key === 'Tab' && !e.shiftKey) {
      // Tab advances the screenplay rhythm: heading → action → character → dialogue …
      const block = findBlock(el.dataset.id);
      if (!block) return;
      const order = ['scene_heading', 'action', 'character', 'parenthetical', 'dialogue', 'transition'];
      const i = order.indexOf(block.type);
      if (i >= 0) {
        e.preventDefault();
        block.type = order[(i + 1) % order.length];
        touch('script');
        renderBody();
        $(`.blk[data-id="${block.id}"]`, body)?.focus();
      }
    } else if (e.key === 'ArrowUp' && el.innerText === '' && !e.shiftKey) {
      const block = findBlock(el.dataset.id);
      if (!block) return;
      const idx = proj.script.blocks.findIndex((b) => b.id === block.id);
      if (idx > 0) {
        const prevEl = $(`.blk[data-id="${proj.script.blocks[idx - 1].id}"]`, body);
        if (prevEl) {
          e.preventDefault();
          prevEl.focus();
        }
      }
    } else if (e.key === 'ArrowDown' && el.innerText === '' && !e.shiftKey) {
      const block = findBlock(el.dataset.id);
      if (!block) return;
      const idx = proj.script.blocks.findIndex((b) => b.id === block.id);
      const nextEl = idx >= 0 && proj.script.blocks[idx + 1] ? $(`.blk[data-id="${proj.script.blocks[idx + 1].id}"]`, body) : null;
      if (nextEl) {
        e.preventDefault();
        nextEl.focus();
      }
    }
  });

  function nextBlockType(type, text) {
    if (type === 'scene_heading') return 'action';
    if (type === 'character') return text.endsWith(')') ? 'dialogue' : 'dialogue';
    if (type === 'parenthetical') return 'dialogue';
    if (type === 'dialogue') return 'character';
    if (type === 'transition') return 'scene_heading';
    if (type === 'act' || type === 'chapter' || type === 'sequence') return 'scene_heading';
    return 'action';
  }

  function createBlockAfter(afterId, type, text) {
    const block = { id: uid('blk'), type, text };
    if (type === 'scene_heading') block.sceneId = null;
    const blocks = proj.script.blocks;
    const idx = blocks.findIndex((b) => b.id === afterId);
    if (idx < 0) blocks.unshift(block);
    else blocks.splice(idx + 1, 0, block);
    return block.id;
  }

  function placeCaretEnd(el) {
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }

  /* -------------------------------------------------------------- slash ---- */
  const SLASH_ITEMS = [
    { type: 'scene_heading', label: 'Nagłówek sceny', desc: 'ZEWN. LOKACJA — NOC', keys: 'scena' },
    { type: 'action', label: 'Opis akcji', desc: 'Co widzimy na ekranie', keys: 'akcja' },
    { type: 'character', label: 'Postać', desc: 'Kto mówi', keys: 'postać' },
    { type: 'parenthetical', label: 'Didaskalia', desc: '(jak mówi)', keys: 'didaskalia' },
    { type: 'dialogue', label: 'Dialog', desc: 'Kwestia', keys: 'dialog' },
    { type: 'transition', label: 'Przejście', desc: 'CIĘCIE DO:', keys: 'przejście' },
    { type: 'act', label: 'Akt', desc: 'Nowy akt', keys: 'akt' },
    { type: 'chapter', label: 'Odcinek / rozdział', desc: 'Podział produkcji', keys: 'rozdział' },
    { type: 'sequence', label: 'Sekwencja', desc: 'Sekwencja w akcie', keys: 'sekwencja' },
    { type: 'note', label: 'Notatka autora', desc: 'Uwaga do tekstu', keys: 'notatka' },
  ];
  let slashState = null;

  function handleSlash(el, ev) {
    const block = findBlock(el.dataset.id);
    if (!block) return;
    const text = el.innerText;
    const m = text.match(/\/([a-ząćęłńóśźż]*)$/i);
    if (!m) {
      closeSlash();
      return;
    }
    const query = m[1].toLowerCase();
    const hits = SLASH_ITEMS.filter((it) => it.keys.includes(query) || it.label.toLowerCase().includes(query));
    showSlash(el, hits, query);
  }

  function showSlash(el, hits, query) {
    if (!hits.length) {
      closeSlash();
      return;
    }
    if (!slashState || slashState.el !== el) {
      slashHost.innerHTML = `<div class="slashmenu" role="listbox"></div>`;
      slashState = { el, index: 0 };
    }
    slashState.hits = hits;
    const menu = $('.slashmenu', slashHost);
    menu.innerHTML = hits.map((h, i) => `<button class="slashmenu__item${i === slashState.index ? ' is-selected' : ''}" type="button" data-slash-pick="${h.type}">
      ${icon(BLOCK_TYPES[h.type]?.icon || 'edit')}<span>${h.label}<br><small style="color:var(--ink-faint);font-family:var(--font-ui)">${h.desc}</small></span><small>${h.keys}</small></button>`).join('');
    const r = el.getBoundingClientRect();
    menu.style.left = `${Math.max(16, r.left + window.scrollX - 40)}px`;
    menu.style.top = `${r.bottom + window.scrollY + 4}px`;
    $$('[data-slash-pick]', menu).forEach((btn) => btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      pickSlash(btn.dataset.slashPick);
    }));
  }

  function pickSlash(type) {
    if (!slashState) return;
    const { el } = slashState;
    const block = findBlock(el.dataset.id);
    if (block) {
      block.text = String(el.innerText).replace(/\/[a-ząćęłńóśźż]*$/i, '').trimEnd();
      block.type = type;
      if (type === 'scene_heading') block.sceneId = block.sceneId || null;
      touch('script');
      closeSlash();
      renderBody();
      $(`.blk[data-id="${block.id}"]`, body)?.focus();
    }
  }

  function closeSlash() {
    slashHost.innerHTML = '';
    slashState = null;
  }

  document.addEventListener('keydown', onSlashKey, true);
  function onSlashKey(e) {
    if (!slashState) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSlash();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      slashState.index = (slashState.index + 1) % slashState.hits.length;
      showSlash(slashState.el, slashState.hits);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      slashState.index = (slashState.index - 1 + slashState.hits.length) % slashState.hits.length;
      showSlash(slashState.el, slashState.hits);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      pickSlash(slashState.hits[slashState.index].type);
    }
  }

  /* --------------------------------------------------------- inline format -- */
  function applyFormat(cmd) {
    document.execCommand(cmd);
    const el = document.activeElement?.closest?.('.blk');
    if (el) syncBlockText(el);
  }

  /* --------------------------------------------------------------- toolbar -- */
  $$('[data-mode]', root).forEach((btn) => btn.addEventListener('click', () => {
    state.view = btn.dataset.mode;
    proj.script.settings = { ...(proj.script.settings || {}), view: state.view };
    touch('script');
    writePrefs({ scriptView: state.view });
    $$('[data-mode]', root).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    sheet.dataset.mode = state.view;
    sheet.classList.toggle('script-prose', state.view === 'prose');
    sheet.classList.toggle('script-prose-wrap', state.view === 'prose');
    reRenderBodyTypes();
  }));
  $$('[data-sheet]', root).forEach((btn) => btn.addEventListener('click', () => {
    state.sheet = btn.dataset.sheet;
    sheet.classList.toggle('script-sheet--paper', state.sheet === 'paper');
    $$('[data-sheet]', root).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    writePrefs({ scriptSheet: state.sheet });
  }));

  function reRenderBodyTypes() {
    if (state.view === 'prose') {
      body.querySelectorAll('.blk--dialogue').forEach((el) => {
        el.style.paddingRight = '0';
      });
      body.style.maxWidth = '78ch';
    }
    updateStats();
  }

  $('[data-block-type]', root).addEventListener('change', (e) => {
    if (!state.blockId) {
      toast('Najpierw kliknij akapit, który chcesz zmienić.', { kind: 'error' });
      return;
    }
    const block = findBlock(state.blockId);
    if (!block) return;
    block.type = e.target.value;
    touch('script');
    renderBody();
    $(`.blk[data-id="${block.id}"]`, body)?.focus();
  });

  $$('[data-fmt]', root).forEach((b) => b.addEventListener('mousedown', (e) => {
    e.preventDefault();
    applyFormat(b.dataset.fmt);
  }));

  function setZoom(z) {
    state.zoom = clamp(z, 80, 150);
    body.style.fontSize = `${(15.5 * state.zoom) / 100}px`;
    $('[data-zoomlabel]', root).textContent = `${state.zoom}%`;
    proj.script.settings = { ...(proj.script.settings || {}), zoom: state.zoom };
    touch('script');
  }
  setZoom(state.zoom);

  $('[data-act="zoom-in"]', root).addEventListener('click', () => setZoom(state.zoom + 10));
  $('[data-act="zoom-out"]', root).addEventListener('click', () => setZoom(state.zoom - 10));

  $('[data-act="comment"]', root).addEventListener('click', () => addComment());
  $('[data-act="flag"]', root).addEventListener('click', () => toggleFlag());
  $('[data-act="save-version"]', root).addEventListener('click', () => saveVersion());
  $('[data-act="versions"]', root).addEventListener('click', () => openVersions());
  $('[data-act="export"]', root).addEventListener('click', (e) => exportMenu(e.currentTarget));
  $('[data-act="new-note"]', root).addEventListener('click', () => newAuthorNote());

  body.addEventListener('click', (e) => {
    const c = e.target.closest('[data-comment]');
    if (!c) return;
    const note = proj.script.notes.find((n) => n.id === c.dataset.comment);
    if (!note) return;
    promptDialog({
      title: 'Komentarz',
      label: 'Treść komentarza',
      value: note.text,
      multiline: true,
      confirmLabel: 'Zapisz',
    }).then((v) => {
      if (v == null) return;
      note.text = v;
      touch('script');
      renderBody();
    });
  });

  /* ----------------------------------------------------------- comments ---- */
  function addComment() {
    if (!state.blockId) {
      toast('Kliknij akapit, do którego chcesz dodać komentarz.', { kind: 'error' });
      return;
    }
    promptDialog({
      title: 'Komentarz do fragmentu',
      label: 'Komentarz',
      placeholder: 'np. Sprawdzić, czy to brzmi naturalnie…',
      multiline: true,
      confirmLabel: 'Dodaj komentarz',
    }).then((v) => {
      if (!v) return;
      proj.script.notes.push({ id: uid('c'), text: v, blockId: state.blockId, createdAt: new Date().toISOString(), resolved: false });
      touch('script');
      logActivity({ kind: 'note', icon: 'comment', text: 'Dodano komentarz w scenariuszu' });
      renderBody();
      toast('Komentarz dodany.', { kind: 'ok' });
    });
  }

  function toggleFlag() {
    if (!state.blockId) {
      toast('Kliknij akapit, który chcesz oznaczyć.', { kind: 'error' });
      return;
    }
    const block = findBlock(state.blockId);
    if (!block) return;
    block.flagged = !block.flagged;
    touch('script');
    renderBody();
    $(`.blk[data-id="${block.id}"]`, body)?.focus();
    toast(block.flagged ? 'Oznaczono do poprawy.' : 'Usunięto oznaczenie.', { kind: 'ok', timeout: 1600 });
  }

  /* ------------------------------------------------------------ versions --- */
  function renderVersions() {
    const versions = proj.script.versions || [];
    if (!versions.length) {
      versionsEl.innerHTML = '<p class="small faint" style="padding:4px 6px">Brak zapisanych wersji.</p>';
      return;
    }
    versionsEl.innerHTML = versions.map((v) => html`
      <button class="tocitem" type="button" data-version="${v.id}">
        ${icon('versions')}
        <span>${esc(v.label)}<small style="display:block;font-size:9.5px;color:var(--ink-faint);font-family:var(--font-ui);font-weight:400">${fmtRelative(v.at)} · ${v.words || 0} słów</small></span>
      </button>`).join('');
    $$('[data-version]', versionsEl).forEach((el) => el.addEventListener('click', () => {
      const v = proj.script.versions.find((x) => x.id === el.dataset.version);
      if (!v) return;
      contextMenu([
        { label: 'Podgląd', icon: 'eye', onClick: () => previewVersion(v) },
        { label: 'Przywróć tę wersję', icon: 'undo', onClick: async () => {
          const ok = await confirmDialog({ title: 'Przywrócić wersję?', message: `Scenariusz zostanie zastąpiony wersją „${v.label}”. Obecny stan zostanie zapisany jako nowa wersja przed zmianą.`, confirmLabel: 'Przywróć' });
          if (!ok) return;
          restoreVersion(v.id);
          renderBody();
          renderVersions();
          toast('Wersja przywrócona.', { kind: 'ok' });
        } },
      ], { anchor: el, align: 'start' });
    }));
  }

  function previewVersion(v) {
    const words = (v.blocks || []).reduce((n, b) => n + String(b.text || '').trim().split(/\s+/).filter(Boolean).length, 0);
    openModal({
      title: v.label,
      subtitle: `${fmtDateTime(v.at)} · ${words} słów`,
      size: 'lg',
      body: `<div class="script-sheet" style="margin:0"><div class="script-body" style="font-size:13px;max-height:60vh;overflow:auto">
        ${(v.blocks || []).slice(0, 400).map((b) => `<div class="blk blk--${b.type}">${esc(b.text)}</div>`).join('')}
      </div></div>`,
      actions: [{ label: 'Zamknij', onClick: (h) => h.close() }],
    });
  }

  function saveVersion() {
    const label = promptDialog({
      title: 'Zapisz wersję scenariusza',
      label: 'Nazwa wersji',
      value: `Wersja ${new Date().toLocaleString('pl-PL')}`,
      confirmLabel: 'Zapisz wersję',
    });
    label.then((v) => {
      if (!v) return;
      snapshotVersion(v);
      renderVersions();
      logActivity({ kind: 'script', icon: 'versions', text: `Zapisano wersję: ${v}` });
      toast(`Wersja „${v}” zapisana.`, { kind: 'ok' });
    });
  }

  function openVersions() {
    openInspector({ title: 'Historia wersji', body: '<div data-insp-versions></div>' });
    const host = $('[data-insp-versions]');
    if (!host) return;
    const versions = proj.script.versions || [];
    host.innerHTML = versions.length
      ? `<div class="rows">${versions.map((v) => html`
          <div class="rowitem">
            <span class="rowitem__main"><strong>${esc(v.label)}</strong><span>${fmtDateTime(v.at)} · ${v.words || 0} słów</span></span>
            <span class="rowitem__side">
              <button class="iconbtn iconbtn--sm" type="button" data-prev="${v.id}" title="Podgląd">${icon('eye')}</button>
              <button class="iconbtn iconbtn--sm" type="button" data-restore="${v.id}" title="Przywróć">${icon('undo')}</button>
            </span>
          </div>`).join('')}</div>`
      : '<p class="small faint">Brak wersji.</p>';
    $$('[data-prev]', host).forEach((b) => b.addEventListener('click', () => previewVersion(versions.find((v) => v.id === b.dataset.prev))));
    $$('[data-restore]', host).forEach((b) => b.addEventListener('click', async () => {
      const v = versions.find((x) => x.id === b.dataset.restore);
      const ok = await confirmDialog({ title: 'Przywrócić wersję?', message: `„${v.label}” zastąpi obecny scenariusz.`, confirmLabel: 'Przywróć' });
      if (!ok) return;
      restoreVersion(v.id);
      renderBody();
      renderVersions();
      closeInspector();
      toast('Wersja przywrócona.', { kind: 'ok' });
    }));
  }

  /* -------------------------------------------------------- author notes --- */
  function renderAuthorNotes() {
    const notes = proj.script.notes || [];
    anotesEl.innerHTML = notes.length
      ? notes.map((n) => html`<button class="tocitem" type="button" data-anote="${n.id}">
          ${icon(n.resolved ? 'check' : 'comment')}
          <span>${esc((n.text || 'Komentarz').slice(0, 42))}</span>
        </button>`).join('')
      : '<p class="small faint" style="padding:4px 6px">Brak komentarzy. Dodaj komentarz do fragmentu.</p>';
    $$('[data-anote]', anotesEl).forEach((el) => el.addEventListener('click', () => {
      const note = notes.find((n) => n.id === el.dataset.anote);
      if (!note) return;
      if (note.blockId) gotoBlock(note.blockId);
      promptDialog({
        title: 'Komentarz',
        label: 'Treść',
        value: note.text,
        multiline: true,
        confirmLabel: 'Zapisz',
        extraActions: [],
      }).then((v) => {
        if (v == null) return;
        note.text = v;
        touch('script');
        renderBody();
        renderAuthorNotes();
      });
      // mark resolve via inspector button
      openInspector({
        title: 'Komentarz',
        body: `<div class="stack stack--sm">
          <p class="small muted">${esc(note.text)}</p>
          <p class="tiny faint">${note.createdAt ? fmtDateTime(note.createdAt) : ''}</p>
          <button class="btn btn--sm ${note.resolved ? '' : 'btn--primary'}" type="button" data-resolve>${note.resolved ? 'Oznacz jako otwarty' : 'Oznacz jako rozwiązany'}</button>
          <button class="btn btn--sm btn--danger" type="button" data-del>Usuń komentarz</button>
        </div>`,
      });
      $('[data-resolve]')?.addEventListener('click', () => {
        note.resolved = !note.resolved;
        touch('script');
        renderBody();
        renderAuthorNotes();
        closeInspector();
      });
      $('[data-del]')?.addEventListener('click', () => {
        proj.script.notes = proj.script.notes.filter((x) => x.id !== note.id);
        touch('script');
        renderBody();
        renderAuthorNotes();
        closeInspector();
      });
    }));
  }

  async function newAuthorNote() {
    const v = await promptDialog({ title: 'Notatka autora', label: 'Notatka', multiline: true, confirmLabel: 'Dodaj' });
    if (!v) return;
    proj.script.notes.push({ id: uid('an'), text: v, blockId: state.blockId || null, createdAt: new Date().toISOString(), resolved: false });
    touch('script');
    renderBody();
    renderAuthorNotes();
  }

  /* ------------------------------------------------------------- export ---- */
  function exportMenu(anchor) {
    contextMenu([
      { label: 'Pobierz TXT', icon: 'download', onClick: () => doExport('txt') },
      { label: 'Pobierz PDF (prawdziwy plik)', icon: 'download', onClick: () => doExport('pdf') },
      { label: 'Podgląd PDF w nowej karcie', icon: 'eye', onClick: () => doExport('pdf-tab') },
      { label: 'Pobierz DOCX (Word)', icon: 'download', onClick: () => doExport('docx') },
      { label: 'Pobierz Markdown (.md)', icon: 'download', onClick: () => doExport('md') },
      null,
      { label: 'Drukuj / PDF przeglądarki', icon: 'print', onClick: () => doExport('print') },
    ], { anchor, align: 'end' });
  }

  async function doExport(kind) {
    const blocks = scriptBlocks(proj, { includeNotes: true, includeSceneNumbers: false });
    const base = safeName(proj.title);
    try {
      if (kind === 'txt') {
        download(`${base}-scenariusz.txt`, toText(blocks), 'text/plain;charset=utf-8');
        toast('Scenariusz zapisany jako TXT.', { kind: 'ok' });
      } else if (kind === 'md') {
        download(`${base}-scenariusz.md`, toMarkdown(blocks), 'text/markdown;charset=utf-8');
        toast('Scenariusz zapisany jako Markdown.', { kind: 'ok' });
      } else if (kind === 'pdf' || kind === 'pdf-tab') {
        const opts = { title: proj.title, footer: `${proj.title} · STORY STUDIO`, meta: `${proj.format || ''} · ${proj.genre || ''}`, footerNote: 'Wygenerowano lokalnie w STORY STUDIO — dane przykładowe, jeśli dotyczy.' };
        if (kind === 'pdf') {
          toast('Generowanie PDF…', { timeout: 1600 });
          await exportPDF(blocks, `${base}-scenariusz.pdf`, opts);
          toast('PDF zapisany.', { kind: 'ok' });
        } else {
          await openPDFTab(blocks, opts);
        }
      } else if (kind === 'docx') {
        exportDOCX(blocks, `${base}-scenariusz.docx`, { title: proj.title, footer: `${proj.title} · STORY STUDIO`, coreTitle: proj.title });
        toast('Scenariusz zapisany jako DOCX.', { kind: 'ok' });
      } else if (kind === 'print') {
        window.print();
      }
    } catch (err) {
      console.error(err);
      toast(`Eksport nie powiódł się: ${err.message || err}`, { kind: 'error', timeout: 6000 });
    }
  }

  /* --------------------------------------------------------- title fields -- */
  $('[data-title]', root).addEventListener('input', debounce((e) => {
    proj.title = e.target.innerText.trim() || 'Bez tytułu';
    touch('meta');
    ctx.refresh();
  }, 400));
  $('[data-subtitle]', root).addEventListener('input', debounce((e) => {
    proj.subtitle = e.target.innerText.trim();
    touch('meta');
  }, 400));

  /* ------------------------------------------------------------ keyboard --- */
  document.addEventListener('keydown', onKey);
  function onKey(e) {
    const meta = e.metaKey || e.ctrlKey;
    if (!meta) return;
    const k = e.key.toLowerCase();
    if (k === 'b' || k === 'i' || k === 'u') {
      if (document.activeElement?.closest?.('.blk') || document.activeElement?.closest?.('.script-body')) {
        e.preventDefault();
        applyFormat(k === 'b' ? 'bold' : k === 'i' ? 'italic' : 'underline');
      }
    }
    if (k === 'enter') {
      e.preventDefault();
      saveVersion();
    }
    if (e.shiftKey && k === 'f') {
      e.preventDefault();
      state.focusMode = !state.focusMode;
      root.querySelector('.script-side').style.display = state.focusMode ? 'none' : '';
      sheet.style.maxWidth = state.focusMode ? '760px' : '';
    }
  }

  /* ---------------------------------------------------------------- sync --- */
  // persist typing that is still in the debounce window when leaving
  const onStoreWrite = () => updateStats();
  const off = window.__ssStore?.bus?.on?.('save:status', onStoreWrite);

  ctx.setCleanup(() => {
    document.removeEventListener('keydown', onSlashKey, true);
    document.removeEventListener('keydown', onKey);
    const active = document.activeElement?.closest?.('.blk');
    if (active) syncBlockText(active);
    flushSave();
  });

  renderBody();
  renderVersions();
  renderAuthorNotes();
  // restore cursor position
  if (proj.script.cursor) {
    const el = $(`.blk[data-id="${proj.script.cursor}"]`, body);
    if (el) setTimeout(() => el.focus(), 80);
  }
  if (ctx.route.sub === 'print') setTimeout(() => window.print(), 400);

  // subbar with chapter/act quick nav
  ctx.setSubbar(html`
    <div class="seg" role="group" aria-label="Szybka nawigacja">
      <a class="btn btn--sm btn--quiet" href="#/scenes">${icon('scenes')} Sceny</a>
      <a class="btn btn--sm btn--quiet" href="#/characters">${icon('users')} Postacie</a>
      <a class="btn btn--sm btn--quiet" href="#/storyboard">${icon('storyboard')} Storyboard</a>
      <a class="btn btn--sm btn--quiet" href="#/notes">${icon('note')} Notatki</a>
    </div>
    <div class="subbar__spacer"></div>
    <span class="badge badge--${state.view === 'screenplay' ? 'accent' : 'info'}">${state.view === 'screenplay' ? 'Tryb profesjonalny' : 'Tryb prozy'}</span>
    <button class="btn btn--sm btn--ghost" type="button" data-sub-act="scenesync">${icon('link')}<span>Synchronizuj sceny z tekstem</span></button>
    <button class="btn btn--sm btn--ghost" type="button" data-sub-act="import-scene">${icon('scenes')}<span>Wstaw nagłówek sceny</span></button>
  `);
  $('[data-sub-act="scenesync"]')?.addEventListener('click', () => syncScenesToScript());
  $('[data-sub-act="import-scene"]')?.addEventListener('click', () => insertSceneHeading());

  function insertSceneHeading() {
    const proj2 = current();
    if (!proj2.scenes.length) {
      toast('Najpierw dodaj scenę w module Sceny.', { kind: 'error' });
      return;
    }
    const pick = openModal({
      title: 'Wstaw nagłówek sceny',
      subtitle: 'Nagłówek powiąże blok z kartą sceny (dwukierunkowo).',
      size: 'md',
      body: `<div class="rows">${proj2.scenes.map((s) => `<button class="rowitem" type="button" data-pick="${s.id}" style="background:none;text-align:left">
        <span class="rowitem__main"><strong>#${s.number} ${esc(s.title)}</strong><span>${esc(s.locationName)} · ${esc(s.timeOfDay)}</span></span>
        <span class="rowitem__side">${icon('chevron-right')}</span>
      </button>`).join('')}</div>`,
      actions: [{ label: 'Anuluj', onClick: (h) => h.close() }],
    });
    $$('[data-pick]', pick.body).forEach((btn) => btn.addEventListener('click', () => {
      const s = proj2.scenes.find((x) => x.id === btn.dataset.pick);
      const header = `${s.interior === 'INT' ? 'WN.' : 'ZEWN.'} ${s.locationName.toUpperCase()}${s.timeOfDay ? ` — ${s.timeOfDay.toUpperCase()}` : ''}`;
      const block = { id: uid('blk'), type: 'scene_heading', text: header, sceneId: s.id };
      proj2.script.blocks.push(block);
      proj2.script.blocks.push({ id: uid('blk'), type: 'action', text: '' });
      touch('script');
      pick.close();
      renderBody();
      gotoBlock(block.id);
      toast('Nagłówek sceny wstawiony.', { kind: 'ok' });
    }));
  }

  async function syncScenesToScript() {
    const proj2 = current();
    const headingBlocks = proj2.script.blocks.filter((b) => b.type === 'scene_heading');
    let linked = 0;
    for (const b of headingBlocks) {
      if (b.sceneId) {
        linked++;
        continue;
      }
      const text = b.text.toLowerCase();
      const scene = proj2.scenes.find((s) => text.includes(s.locationName.toLowerCase().split(',')[0].slice(0, 14)) || text.includes(s.title.toLowerCase()));
      if (scene) {
        b.sceneId = scene.id;
        linked++;
      }
    }
    touch('script');
    renderBody();
    toast(`Powiązano ${linked} z ${headingBlocks.length} nagłówków scen z kartami scen.`, { kind: 'ok' });
  }
}
