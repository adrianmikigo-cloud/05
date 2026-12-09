/* ==========================================================================
   STORY STUDIO — UI kit
   Toasts, modal dialogs, confirm/prompt, context menus, inspector, lightbox,
   command palette, form field builders, drag helpers, file reading.
   ========================================================================== */
import { $, $$, esc, html, icon, focusTrap, uid, clamp, isMac } from './utils.js';
import { t } from '../i18n.js';
import { bus } from './store.js';

const modalRoot = () => $('#modalRoot');
const menuRoot = () => $('#menuRoot');
const paletteRoot = () => $('#paletteRoot');
const toastRoot = () => $('#toasts');

/* -------------------------------------------------------------------------
   TOASTS
   ------------------------------------------------------------------------- */
export function toast(message, { kind = 'info', title = '', timeout = 3600 } = {}) {
  const host = toastRoot();
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast${kind === 'ok' ? ' toast--ok' : kind === 'error' ? ' toast--error' : ''}`;
  const glyph = kind === 'ok' ? 'check' : kind === 'error' ? 'warning' : 'info';
  el.innerHTML = `${icon(glyph)}<div class="toast__body">${title ? `<strong>${esc(title)}</strong>` : ''}<span>${esc(message)}</span></div>`;
  host.appendChild(el);
  const kill = () => {
    el.style.transition = 'opacity 180ms, transform 180ms';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 200);
  };
  const timer = setTimeout(kill, timeout);
  el.addEventListener('click', () => {
    clearTimeout(timer);
    kill();
  });
  return kill;
}

/* -------------------------------------------------------------------------
   MODALS
   ------------------------------------------------------------------------- */
const openModals = [];

export function openModal({
  title = '',
  subtitle = '',
  body = '',
  size = '',
  actions = [],
  footerLeft = '',
  dismissible = true,
  className = '',
  onMount,
  onClose,
} = {}) {
  const host = modalRoot();
  const scrim = document.createElement('button');
  scrim.type = 'button';
  scrim.className = 'scrim';
  scrim.setAttribute('aria-label', t('common.close'));

  const modal = document.createElement('div');
  modal.className = `modal${size ? ` modal--${size}` : ''}${className ? ` ${className}` : ''}`;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  const titleId = uid('mt');
  modal.setAttribute('aria-labelledby', titleId);

  modal.innerHTML = html`
    <div class="modal__head">
      <div class="grow">
        <h2 id="${titleId}">${title}</h2>
        ${subtitle ? html`<p>${subtitle}</p>` : ''}
      </div>
      <button class="iconbtn" type="button" data-close aria-label="${t('common.close')}">${icon('x')}</button>
    </div>
    <div class="modal__body"></div>
    ${actions.length || footerLeft ? html`<div class="modal__foot">${footerLeft ? html`<div class="left"></div>` : ''}<div class="grow"></div></div>` : ''}
  `;
  const bodyEl = $('.modal__body', modal);
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body instanceof Node) bodyEl.appendChild(body);

  const foot = $('.modal__foot', modal);
  if (foot) {
    const left = $('.left', foot);
    if (left && typeof footerLeft === 'string') left.innerHTML = footerLeft;
    else if (left && footerLeft instanceof Node) left.appendChild(footerLeft);
    if (left && !left.innerHTML.trim()) left.remove();
    const grow = $('.grow', foot);
    if (!left) grow?.remove();
  }

  host.appendChild(scrim);
  host.appendChild(modal);
  host.dataset.open = 'true';

  const handle = {
    el: modal,
    body: bodyEl,
    foot,
    close(result) {
      const i = openModals.indexOf(handle);
      if (i >= 0) openModals.splice(i, 1);
      releaseTrap();
      modal.remove();
      scrim.remove();
      if (!openModals.length) host.dataset.open = 'false';
      onClose?.(result);
    },
    setActions(list) {
      if (!foot) return;
      $$('[data-act]', foot).forEach((n) => n.remove());
      for (const a of list) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn ${a.variant ? `btn--${a.variant}` : ''}`;
        btn.dataset.act = a.id || a.label;
        if (a.icon) btn.innerHTML = `${icon(a.icon)}<span>${esc(a.label)}</span>`;
        else btn.textContent = a.label;
        if (a.disabled) btn.disabled = true;
        btn.addEventListener('click', () => a.onClick?.(handle));
        foot.appendChild(btn);
      }
    },
    setBody(content) {
      if (typeof content === 'string') bodyEl.innerHTML = content;
      else {
        bodyEl.textContent = '';
        bodyEl.appendChild(content);
      }
    },
  };

  for (const a of actions) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${a.variant ? `btn--${a.variant}` : ''}`;
    if (a.id) btn.dataset.act = a.id;
    if (a.icon) btn.innerHTML = `${icon(a.icon)}<span>${esc(a.label)}</span>`;
    else btn.textContent = a.label;
    if (a.disabled) btn.disabled = true;
    btn.addEventListener('click', () => a.onClick?.(handle));
    foot?.appendChild(btn);
  }

  const releaseTrap = focusTrap(modal);
  openModals.push(handle);

  const closeBtn = $('[data-close]', modal);
  closeBtn?.addEventListener('click', () => handle.close());
  scrim.addEventListener('click', () => {
    if (dismissible) handle.close();
  });
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dismissible) {
      e.stopPropagation();
      handle.close();
    }
  });

  onMount?.(handle);
  // focus first sensible control
  requestAnimationFrame(() => {
    const auto = $('[autofocus]', modal) || $('input:not([type=hidden]), textarea, select, button.btn--primary', bodyEl);
    auto?.focus?.();
  });
  return handle;
}

export function closeAllModals() {
  while (openModals.length) openModals[openModals.length - 1].close();
}

export function confirmDialog({
  title = 'Potwierdź akcję',
  message = '',
  confirmLabel = 'Potwierdź',
  cancelLabel = 'Anuluj',
  danger = false,
  detail = '',
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    const m = openModal({
      title,
      size: 'sm',
      body: html`<div class="stack stack--sm">
        <p style="font-size:13.5px;line-height:1.6;color:var(--ink-soft)">${message}</p>
        ${detail ? html`<p class="small muted">${detail}</p>` : ''}
      </div>`,
      actions: [
        { label: cancelLabel, onClick: (h) => { done(false); h.close(); } },
        {
          label: confirmLabel,
          variant: danger ? 'danger' : 'primary',
          onClick: (h) => { done(true); h.close(); },
        },
      ],
      onClose: () => done(false),
    });
    m.el.querySelector('.modal__foot .btn:last-child')?.focus();
  });
}

export function promptDialog({
  title = 'Wprowadź wartość',
  label = '',
  value = '',
  placeholder = '',
  multiline = false,
  confirmLabel = 'Zapisz',
  help = '',
  validate,
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    const fieldId = uid('pf');
    const body = html`
      <div class="stack stack--sm">
        ${label ? html`<label class="flabel" for="${fieldId}">${label}</label>` : ''}
        ${multiline
          ? html`<textarea class="textarea" id="${fieldId}" rows="4" placeholder="${placeholder}">${value}</textarea>`
          : html`<input class="input" id="${fieldId}" value="${value}" placeholder="${placeholder}" autofocus />`}
        ${help ? html`<p class="small faint">${help}</p>` : ''}
        <p class="small" data-err style="color:var(--danger);display:none"></p>
      </div>`;
    const m = openModal({
      title,
      size: 'sm',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => { done(null); h.close(); } },
        {
          label: confirmLabel,
          variant: 'primary',
          onClick: (h) => submit(h),
        },
      ],
      onClose: () => done(null),
    });
    const input = $('input, textarea', m.body);
    const err = $('[data-err]', m.body);
    function submit(h) {
      const v = input.value.trim();
      const msg = validate ? validate(v) : v ? null : 'To pole jest wymagane.';
      if (msg) {
        err.textContent = msg;
        err.style.display = 'block';
        input.focus();
        return;
      }
      done(v);
      h.close();
    }
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !multiline) {
        e.preventDefault();
        submit(m);
      }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(m);
    });
    input?.focus();
    input?.select?.();
  });
}

/* -------------------------------------------------------------------------
   CONTEXT MENU
   ------------------------------------------------------------------------- */
export function contextMenu(items, { x, y, anchor, align = 'start' } = {}) {
  const host = menuRoot();
  host.textContent = '';
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.setAttribute('role', 'menu');
  for (const item of items) {
    if (!item) continue;
    if (item.sep) {
      const hr = document.createElement('hr');
      menu.appendChild(hr);
      continue;
    }
    if (item.label && item.heading) {
      const l = document.createElement('div');
      l.className = 'menu__label';
      l.textContent = item.label;
      menu.appendChild(l);
      continue;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    if (item.danger) b.className = 'is-danger';
    b.innerHTML = `${item.icon ? icon(item.icon) : ''}<span>${esc(item.label)}</span>${item.checked ? `<span class="menu__check">${icon('check')}</span>` : ''}`;
    b.addEventListener('click', () => {
      close();
      item.onClick?.();
    });
    menu.appendChild(b);
  }
  host.appendChild(menu);
  host.dataset.open = 'true';

  const place = () => {
    const pad = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left;
    let top;
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      left = align === 'end' ? r.right - menu.offsetWidth : r.left;
      top = r.bottom + 6;
    } else {
      left = x;
      top = y;
    }
    left = clamp(left, pad, vw - menu.offsetWidth - pad);
    top = clamp(top, pad, vh - menu.offsetHeight - pad);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  };
  place();

  function close() {
    host.textContent = '';
    host.dataset.open = 'false';
    document.removeEventListener('mousedown', onDoc, true);
    document.removeEventListener('keydown', onKey, true);
  }
  function onDoc(e) {
    if (!menu.contains(e.target)) close();
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
  }
  setTimeout(() => {
    document.addEventListener('mousedown', onDoc, true);
    document.addEventListener('keydown', onKey, true);
  }, 0);
  return { close };
}

/* -------------------------------------------------------------------------
   INSPECTOR (right side panel)
   ------------------------------------------------------------------------- */
let inspectorCloser = null;

export function openInspector({ title = '', body = '', width, actions = [] } = {}) {
  const el = $('#inspector');
  if (!el) return null;
  inspectorCloser?.();
  el.hidden = false;
  if (width) el.style.width = `min(${width}px, 100vw)`;
  el.innerHTML = html`
    <div class="inspector__head">
      <h3 class="grow">${title}</h3>
      ${actions.map((a) => html`<button class="iconbtn" type="button" data-ia="${a.id}" data-tip="${a.label}" aria-label="${a.label}">${icon(a.icon)}</button>`)}
      <button class="iconbtn" type="button" data-ia="close" aria-label="${t('common.close')}">${icon('x')}</button>
    </div>
    <div class="inspector__body"></div>
  `;
  const bodyEl = $('.inspector__body', el);
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body instanceof Node) bodyEl.appendChild(body);
  const onKey = (e) => {
    if (e.key === 'Escape' && !document.querySelector('.modal')) closeInspector();
  };
  document.addEventListener('keydown', onKey);
  $$('[data-ia]', el).forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.ia;
      if (id === 'close') closeInspector();
      else actions.find((a) => a.id === id)?.onClick?.();
    });
  });
  inspectorCloser = () => {
    el.hidden = true;
    el.innerHTML = '';
    el.style.width = '';
    document.removeEventListener('keydown', onKey);
  };
  return { el, body: bodyEl, close: closeInspector };
}
export function closeInspector() {
  inspectorCloser?.();
  inspectorCloser = null;
}

/* -------------------------------------------------------------------------
   LIGHTBOX / MEDIA PREVIEW
   ------------------------------------------------------------------------- */
let mediaEl = null;

export function closeLightbox() {
  mediaEl?.pause?.();
  mediaEl = null;
  closeAllModals();
}

export function previewMedia({ src, kind = 'image', title = '', caption = '', actions = '' } = {}) {
  mediaEl = null;
  let inner = '';
  if (kind === 'video') {
    mediaEl = document.createElement('video');
    Object.assign(mediaEl, { src, controls: true, autoplay: true, loop: false, playsInline: true });
    mediaEl.style.width = '100%';
    mediaEl.style.maxHeight = '70vh';
    mediaEl.style.borderRadius = '8px';
    mediaEl.style.background = '#000';
    inner = '';
  } else if (kind === 'audio') {
    mediaEl = document.createElement('audio');
    Object.assign(mediaEl, { src, controls: true, autoplay: true });
    mediaEl.style.width = '100%';
    mediaEl.style.margin = '18px 0';
  } else {
    inner = html`<img src="${src}" alt="${title}" style="width:100%;max-height:72vh;object-fit:contain;border-radius:8px;background:var(--bg-deep)" />`;
  }
  const body = document.createElement('div');
  body.innerHTML = `<div class="stack stack--sm">${inner}${caption ? `<p class="small muted">${caption}</p>` : ''}${actions}</div>`;
  if (mediaEl) $('.stack', body).prepend(mediaEl);
  const m = openModal({
    title,
    size: 'xl',
    body,
    actions: [{ label: t('common.close'), onClick: (h) => h.close() }],
  });
  m.el.style.background = 'color-mix(in srgb, var(--surface) 96%, black)';
  return m;
}

/* -------------------------------------------------------------------------
   COMMAND PALETTE
   ------------------------------------------------------------------------- */
let paletteOpen = false;

export function isPaletteOpen() {
  return paletteOpen;
}

/**
 * sources: array of {label, items: [{id, title, hint, icon, run, keywords}]}
 */
export function openPalette(searchSources) {
  if (paletteOpen) {
    closePalette();
    return;
  }
  paletteOpen = true;
  const host = paletteRoot();
  host.textContent = '';
  const wrap = document.createElement('div');
  wrap.className = 'palette';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.innerHTML = html`
    <div class="palette__input">
      ${icon('search')}
      <input type="text" placeholder="${t('search.hint')}" aria-label="${t('search.palette')}" autocomplete="off" spellcheck="false" />
      <kbd>ESC</kbd>
    </div>
    <div class="palette__list" role="listbox"></div>
  `;
  const scrim = document.createElement('button');
  scrim.type = 'button';
  scrim.className = 'scrim';
  scrim.setAttribute('aria-label', t('common.close'));
  host.appendChild(scrim);
  host.appendChild(wrap);
  host.dataset.open = 'true';

  const input = $('input', wrap);
  const list = $('.palette__list', wrap);
  let selected = 0;
  let flat = [];
  const groups = searchSources();

  function render(q) {
    const norm = q.trim().toLowerCase();
    flat = [];
    let out = '';
    for (const g of groups) {
      const items = g.items
        .filter((it) => !norm || `${it.title} ${it.hint || ''} ${it.keywords || ''}`.toLowerCase().includes(norm))
        .slice(0, norm ? 8 : 5);
      if (!items.length) continue;
      out += `<div class="palette__group">${esc(g.label)}</div>`;
      for (const it of items) {
        const idx = flat.length;
        flat.push(it);
        out += `<button class="presult${idx === selected ? ' is-selected' : ''}" type="button" data-idx="${idx}" role="option">
          ${icon(it.icon || 'chevron-right')}
          <span>${it.titleHtml || esc(it.title)}</span>
          ${it.hint ? `<small>${esc(it.hint)}</small>` : ''}
        </button>`;
      }
    }
    if (!flat.length) out = `<div class="palette__empty">${t('search.noResults')}</div>`;
    list.innerHTML = out;
    $$('.presult', list).forEach((btn) => {
      btn.addEventListener('click', () => run(Number(btn.dataset.idx)));
      btn.addEventListener('mousemove', () => {
        selected = Number(btn.dataset.idx);
        $$('.presult', list).forEach((b) => b.classList.toggle('is-selected', Number(b.dataset.idx) === selected));
      });
    });
  }

  function run(idx) {
    const it = flat[idx];
    if (!it) return;
    closePalette();
    it.run?.();
  }

  function closePalette() {
    paletteOpen = false;
    host.textContent = '';
    host.dataset.open = 'false';
    document.removeEventListener('keydown', onKey, true);
    release?.();
  }
  const release = focusTrap(wrap);

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      selected = Math.min(flat.length - 1, selected + 1);
      render(input.value);
      $$('.presult', list)[selected]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selected = Math.max(0, selected - 1);
      render(input.value);
      $$('.presult', list)[selected]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(selected);
    }
  }
  input.addEventListener('input', () => {
    selected = 0;
    render(input.value);
  });
  scrim.addEventListener('click', closePalette);
  document.addEventListener('keydown', onKey, true);
  render('');
  input.focus();
}

/* -------------------------------------------------------------------------
   FORM BUILDERS
   ------------------------------------------------------------------------- */
export function field({ label, name, value = '', type = 'text', placeholder = '', options = [], rows, help, span = false, attrs = '' }) {
  const id = `f_${name}_${Math.random().toString(36).slice(2, 6)}`;
  let control = '';
  if (type === 'textarea') control = `<textarea class="textarea" id="${id}" name="${name}" rows="${rows || 3}" placeholder="${esc(placeholder)}" ${attrs}>${esc(value)}</textarea>`;
  else if (type === 'select') {
    control = `<select class="select" id="${id}" name="${name}" ${attrs}>${options
      .map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`)
      .join('')}</select>`;
  } else if (type === 'checkbox') {
    return `<label class="check${span ? ' span2' : ''}" style="align-self:end;padding-bottom:8px"><input type="checkbox" id="${id}" name="${name}" ${value ? 'checked' : ''} ${attrs}/> ${esc(label)}</label>`;
  } else if (type === 'range') {
    control = `<div class="row"><input type="range" id="${id}" name="${name}" value="${esc(value)}" ${attrs} style="flex:1;accent-color:var(--accent)" /><output style="min-width:44px;text-align:right;font-family:var(--font-mono);font-size:12px">${esc(value)}</output></div>`;
  } else {
    control = `<input class="input" type="${type}" id="${id}" name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${attrs}/>`;
  }
  return `<div class="field${span ? ' span2' : ''}" ${span ? 'data-span="2"' : ''}>
    ${label ? `<label class="flabel" for="${id}">${esc(label)}</label>` : ''}
    ${control}
    ${help ? `<p class="tiny faint">${esc(help)}</p>` : ''}
  </div>`;
}

/** Serialise a form element into a plain object. */
export function readForm(formEl) {
  const out = {};
  $$('[name]', formEl).forEach((el) => {
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'number' || el.type === 'range') out[el.name] = el.value === '' ? '' : Number(el.value);
    else out[el.name] = el.value;
  });
  return out;
}

export function formDialog({ title, subtitle, fieldsHtml, values, onSubmit, submitLabel = 'Zapisz', size = '', extraActions = [], validate }) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const body = `<form class="fieldgrid" data-form novalidate>${fieldsHtml}</form>`;
    const m = openModal({
      title,
      subtitle,
      size,
      body,
      dismissible: true,
      actions: [
        ...extraActions,
        { label: 'Anuluj', onClick: (h) => { done(null); h.close(); } },
        {
          label: submitLabel,
          variant: 'primary',
          onClick: (h) => {
            const values2 = readForm($('[data-form]', h.body));
            const err = validate ? validate(values2) : null;
            if (err) {
              toast(err, { kind: 'error' });
              return;
            }
            onSubmit?.(values2);
            done(values2);
            h.close();
          },
        },
      ],
      onClose: () => done(null),
    });
    const form = $('[data-form]', m.body);
    form.addEventListener('submit', (e) => e.preventDefault());
    if (values) {
      for (const [k, v] of Object.entries(values)) {
        const el = form.querySelector(`[name="${k}"]`);
        if (el) {
          if (el.type === 'checkbox') el.checked = !!v;
          else el.value = v;
        }
      }
    }
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
        e.preventDefault();
        m.el.querySelector('.modal__foot .btn--primary')?.click();
      }
    });
  });
}

/* -------------------------------------------------------------------------
   FILE READING
   ------------------------------------------------------------------------- */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error || new Error('Nie udało się odczytać pliku'));
    fr.readAsDataURL(file);
  });
}

export function pickFiles({ accept = 'image/*,video/*,audio/*', multiple = true } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    document.body.appendChild(input);
    input.addEventListener('change', () => {
      const files = Array.from(input.files || []);
      input.remove();
      resolve(files);
    });
    input.addEventListener('cancel', () => {
      input.remove();
      resolve([]);
    });
    input.click();
  });
}

/* -------------------------------------------------------------------------
   DRAG & DROP (list reordering, pointer based with HTML5 fallback)
   ------------------------------------------------------------------------- */
export function enableListDnD(container, { itemSelector, handleSelector, onReorder, axis = 'y' }) {
  let dragging = null;
  let placeholder = null;

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const handle = handleSelector ? e.target.closest(handleSelector) : e.target.closest(itemSelector);
    if (!handle || !container.contains(handle)) return;
    const item = handle.closest(itemSelector);
    if (!item) return;

    const startRect = item.getBoundingClientRect();
    let moved = false;
    const startX = e.clientX;
    const startY = e.clientY;
    let overEl = null;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.abs(axis === 'y' ? dy : dx) < 6) return;
      if (!moved) {
        moved = true;
        item.dataset.dragging = 'true';
        item.style.pointerEvents = 'none';
        dragging = item;
        placeholder = item.cloneNode(true);
        placeholder.style.visibility = 'hidden';
        placeholder.style.height = `${startRect.height}px`;
        item.after(placeholder);
        document.body.style.cursor = 'grabbing';
      }
      item.style.position = 'fixed';
      item.style.left = `${startRect.left}px`;
      item.style.top = `${startRect.top + dy}px`;
      item.style.width = `${startRect.width}px`;
      item.style.zIndex = '999';
      item.style.pointerEvents = 'none';

      const siblings = $$(itemSelector, container).filter((el) => el !== item && el !== placeholder);
      overEl = null;
      for (const sib of siblings) {
        const r = sib.getBoundingClientRect();
        if (ev.clientY < r.top + r.height / 2) {
          overEl = sib;
          break;
        }
      }
      if (overEl) container.insertBefore(placeholder, overEl);
      else container.appendChild(placeholder);
    };

    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      if (!moved) return;
      item.style.cssText = '';
      delete item.dataset.dragging;
      document.body.style.cursor = '';
      const order = $$(itemSelector, container)
        .filter((el) => el !== item)
        .map((el) => el.dataset.id);
      const before = placeholder.previousElementSibling;
      const index = before ? before.dataset.id : null;
      placeholder.replaceWith(item);
      placeholder = null;
      dragging = null;
      onReorder?.(item.dataset.id, index ? { afterId: index } : { atStart: true }, order);
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp, { once: true });
  };

  container.addEventListener('pointerdown', onPointerDown);
  return () => container.removeEventListener('pointerdown', onPointerDown);
}

/* -------------------------------------------------------------------------
   THEME / LAYOUT CATALOGUE (used by settings and the switcher)
   ------------------------------------------------------------------------- */
export const LAYOUTS = [
  { id: 'studio', pl: 'Studio', en: 'Studio', descPl: 'Gęsty panel produkcyjny (domyślny)', descEn: 'Dense production shell (default)', swatch: 'rainbow' },
  { id: 'classic', pl: 'Klasyczny', en: 'Classic', descPl: 'Klasyczna siatka, większe kontrolki', descEn: 'Classic grid, larger controls', swatch: 'classic' },
  { id: 'compact', pl: 'Kompaktowy', en: 'Compact', descPl: 'Maksymalna gęstość informacji', descEn: 'Maximum information density', swatch: 'compact' },
  { id: 'cinema', pl: 'Kinowy', en: 'Cinema', descPl: 'Duże media, kinowa winieta', descEn: 'Large media, cinematic vignette', swatch: 'cinema' },
  { id: 'editorial', pl: 'Redakcyjny', en: 'Editorial', descPl: 'Magazynowy rytm, szeryfowe nagłówki', descEn: 'Magazine rhythm, serif headings', swatch: 'editorial' },
  { id: 'brutalist', pl: 'Brutalistyczny', en: 'Brutalist', descPl: 'Ostre krawędzie, mocne kontrasty', descEn: 'Hard edges, strong contrasts', swatch: 'brutalist' },
  { id: 'aurora', pl: 'Aurora', en: 'Aurora', descPl: 'Szkło, gradienty, poświata', descEn: 'Glass, gradients, glow', swatch: 'aurora' },
  { id: 'minimal', pl: 'Minimalny', en: 'Minimal', descPl: 'Płasko, cicho, dużo powietrza', descEn: 'Flat, quiet, generous space', swatch: 'minimal' },
];

export const THEMES = [
  { id: 'midnight', pl: 'Północ', en: 'Midnight', bg: '#0e1119', ac: '#f0b35a', ink: '#eef0f6', mode: 'dark' },
  { id: 'graphite', pl: 'Grafit', en: 'Graphite', bg: '#131417', ac: '#d9d4c7', ink: '#f0f0ee', mode: 'dark' },
  { id: 'aurum', pl: 'Aurum', en: 'Aurum', bg: '#191309', ac: '#e3a648', ink: '#f5ead4', mode: 'dark' },
  { id: 'crimson', pl: 'Karmazyn', en: 'Crimson', bg: '#180b0d', ac: '#e8b04c', ink: '#f6e8e6', mode: 'dark' },
  { id: 'forest', pl: 'Las', en: 'Forest', bg: '#0d1712', ac: '#d3b457', ink: '#e9f0e6', mode: 'dark' },
  { id: 'ocean', pl: 'Ocean', en: 'Ocean', bg: '#081a20', ac: '#e9b95c', ink: '#e3f2f4', mode: 'dark' },
  { id: 'violet', pl: 'Fiolet', en: 'Violet', bg: '#120e1f', ac: '#f0a95e', ink: '#efeaf7', mode: 'dark' },
  { id: 'paper', pl: 'Papier', en: 'Paper', bg: '#f7f3e9', ac: '#a2611c', ink: '#211f1a', mode: 'light' },
];

export function applyAppearance({ theme, layout, motion, lang } = {}) {
  const root = document.documentElement;
  const store = window.__ssStore;
  if (theme) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('ss-theme', theme); } catch (e) {}
    store?.writePrefs?.({ theme });
  }
  if (layout) {
    root.setAttribute('data-layout', layout);
    try { localStorage.setItem('ss-layout', layout); } catch (e) {}
    store?.writePrefs?.({ layout });
  }
  if (lang) root.setAttribute('lang', lang);
  if (motion !== undefined) {
    const reduce = motion === 'reduce' || motion === false;
    if (reduce) root.setAttribute('data-motion', 'reduce');
    else root.removeAttribute('data-motion');
    try { localStorage.setItem('ss-motion', reduce ? 'reduce' : 'full'); } catch (e) {}
  }
}

/* -------------------------------------------------------------------------
   Media badge helpers
   ------------------------------------------------------------------------- */
export const STATUS_META = {
  idea: { pl: 'Pomysł', en: 'Idea', kind: '' },
  outline: { pl: 'Konspekt', en: 'Outline', kind: 'info' },
  draft: { pl: 'Szkic', en: 'Draft', kind: '' },
  writing: { pl: 'W pisaniu', en: 'Writing', kind: 'accent' },
  storyboard: { pl: 'Storyboard', en: 'Storyboard', kind: 'info' },
  production: { pl: 'Produkcja', en: 'In production', kind: 'warn' },
  review: { pl: 'Do akceptacji', en: 'In review', kind: 'warn' },
  done: { pl: 'Gotowe', en: 'Done', kind: 'ok' },
  blocked: { pl: 'Zablokowane', en: 'Blocked', kind: 'danger' },
};

export const ASSET_STATUS = {
  missing: { pl: 'Brak', en: 'Missing', kind: 'danger' },
  requested: { pl: 'Zamówiony', en: 'Requested', kind: 'warn' },
  draft: { pl: 'Szkic', en: 'Draft', kind: '' },
  final: { pl: 'Finalny', en: 'Final', kind: 'ok' },
  archive: { pl: 'Archiwum', en: 'Archive', kind: '' },
};

export function statusBadge(status) {
  const s = STATUS_META[status] || STATUS_META.idea;
  const label = status ? t(`status.${status}`, s.pl) : s.pl;
  return `<span class="badge${s.kind ? ` badge--${s.kind}` : ''}">${esc(label)}</span>`;
}

export function usageBadge(status) {
  const s = ASSET_STATUS[status] || ASSET_STATUS.draft;
  return `<span class="badge${s.kind ? ` badge--${s.kind}` : ''}">${esc(s.pl)}</span>`;
}

export { bus, isMac };
