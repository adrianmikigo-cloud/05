// Building blocks shared by the views.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, html, formValues, field } from '../ui.js';
import { blobUrl, putBlob, readFileAsDataUrl, deleteBlob, forgetBlobUrl } from '../store.js';
import { mutate, project } from '../state.js';
import { makeAsset, uid, nowIso } from '../model.js';
import { formatBytes } from '../utils.js';

export function pageHead({ title, sub = '', actions = '', eyebrow = '' }) {
  return raw(`
    <div class="page-head">
      <div class="page-head__text">
        ${eyebrow ? `<span class="page-head__eyebrow">${esc(eyebrow)}</span>` : ''}
        <h1>${esc(title)}</h1>
        ${sub ? `<p class="page-head__sub">${esc(sub)}</p>` : ''}
      </div>
      ${actions ? `<div class="page-head__actions">${actions}</div>` : ''}
    </div>`);
}

export function card({ title = '', sub = '', body = '', actions = '', tone = '', flush = false, className = '' }) {
  return raw(`
    <section class="card ${tone ? `card--${tone}` : ''} ${flush ? 'card--flush' : ''} ${className}">
      ${title || actions ? `
        <header class="card__head">
          <div>
            ${title ? `<h3>${esc(title)}</h3>` : ''}
            ${sub ? `<p>${esc(sub)}</p>` : ''}
          </div>
          ${actions ? `<div class="card__actions">${actions}</div>` : ''}
        </header>` : ''}
      <div class="card__body">${body}</div>
    </section>`);
}

export function btn(label, { action = '', iconName = '', variant = '', attrs = '', href = '', size = '' } = {}) {
  const cls = `btn ${variant ? `btn--${variant}` : ''} ${size ? `btn--${size}` : ''}`;
  const inner = `${iconName ? icon(iconName, 14) : ''}<span>${esc(label)}</span>`;
  if (href) return raw(`<a class="${cls}" href="${esc(href)}" ${attrs}>${inner}</a>`);
  return raw(`<button class="${cls}" type="button" ${action ? `data-action="${esc(action)}"` : ''} ${attrs}>${inner}</button>`);
}

export function iconBtn(name, { action = '', title = '', attrs = '', variant = '' } = {}) {
  return raw(`<button class="icon-btn ${variant ? `icon-btn--${variant}` : ''}" type="button" ${action ? `data-action="${esc(action)}"` : ''} title="${esc(title)}" aria-label="${esc(title)}" ${attrs}>${icon(name, 15)}</button>`);
}

export const empty = (title, body, action = '') => raw(`
  <div class="empty">
    <span class="empty__icon">${icon('sparkles', 20)}</span>
    <h3>${esc(title)}</h3>
    ${body ? `<p>${esc(body)}</p>` : ''}
    ${action ? `<div class="empty__action">${action}</div>` : ''}
  </div>`);

export function segmented(items, activeId, actionPrefix) {
  return raw(`<div class="segmented">${items.map((item) => {
    const id = typeof item === 'string' ? item : item.id;
    const label = typeof item === 'string' ? item : item.label;
    return `<button type="button" class="${id === activeId ? 'is-active' : ''}" data-action="${esc(actionPrefix)}" data-value="${esc(id)}">${esc(label)}</button>`;
  }).join('')}</div>`);
}

export function thumbBox(assetId, { label = '', ratio = '1 / 1', size = 'md', action = '', badge = '' } = {}) {
  const safeAction = action ? `data-action="${esc(action)}"` : '';
  return raw(`
    <button class="thumb thumb--${size}" style="aspect-ratio:${ratio}" ${safeAction} data-asset="${esc(assetId ?? '')}">
      <span class="thumb__art" data-thumb="${esc(assetId ?? '')}"></span>
      ${badge ? `<span class="thumb__badge">${esc(badge)}</span>` : ''}
      ${label ? `<span class="thumb__label">${esc(label)}</span>` : ''}
      ${!assetId ? `<span class="thumb__empty">${icon('image', 18)}<em>no image</em></span>` : ''}
    </button>`);
}

/** Resolve every [data-thumb] in a root through the blob store. */
export async function hydrateThumbs(root, projectRef = project()) {
  const nodes = [...root.querySelectorAll('[data-thumb]')];
  await Promise.all(nodes.map(async (node) => {
    const id = node.dataset.thumb;
    if (!id) return;
    const asset = (projectRef?.assets ?? []).find((a) => a.id === id);
    if (!asset) return;
    const url = asset.dataUrl || await blobUrl(asset.storageId);
    if (!url) return;
    node.innerHTML = `<img alt="${esc(asset.name)}" src="${url}" loading="lazy">`;
  }));
}

export function assetPicker({ name, value, options, label = 'Image', hint = '', allowNone = true }) {
  return raw(`
    <label class="field">
      <span class="field__label">${esc(label)}</span>
      <select class="input" name="${esc(name)}">
        ${allowNone ? `<option value="">— none —</option>` : ''}
        ${options.map((asset) => `<option value="${esc(asset.id)}" ${asset.id === value ? 'selected' : ''}>${esc(asset.name)}</option>`).join('')}
      </select>
      ${hint ? `<span class="field__hint">${esc(hint)}</span>` : ''}
    </label>`);
}

export function characterOptions(projectRef, selected = []) {
  return (projectRef.characters ?? []).map((c) => `
    <option value="${esc(c.id)}" ${selected.includes(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
}

export function locationOptions(projectRef, selected = '') {
  return [`<option value="">— none —</option>`, ...(projectRef.locations ?? []).map((l) =>
    `<option value="${esc(l.id)}" ${l.id === selected ? 'selected' : ''}>${esc(l.name)}</option>`)].join('');
}

/* -------------------------------------------------------------- file intake --- */

/**
 * Store one File as an asset. Images are also inlined as a data URL when small
 * enough that the extra copy is harmless (under 400 KB), which keeps exports
 * self-contained; everything else lives in the blob store.
 */
export async function ingestFile(file, { folder = 'IMAGES', links = {}, kind = null, name = null } = {}) {
  const p = project();
  if (!p) return null;
  const isImage = file.type.startsWith('image/');
  const id = uid('asset');
  let dataUrl = null;
  if (isImage && file.size < 400 * 1024) {
    try { dataUrl = await readFileAsDataUrl(file); } catch { dataUrl = null; }
  }
  await putBlob(id, file);
  const asset = makeAsset({
    id,
    name: name ?? file.name.replace(/\.[a-z0-9]+$/i, ''),
    kind: kind ?? (isImage ? 'image' : file.type.startsWith('audio') ? 'audio' : file.type.startsWith('video') ? 'video' : 'file'),
    mime: file.type,
    size: file.size,
    storageId: id,
    dataUrl,
    folder,
    links: { ...links },
    createdAt: nowIso(),
  });
  mutate((proj) => { proj.assets.push(asset); });
  return asset;
}

export function dropzone({ id, label = 'Drop files here or click to upload', hint = 'PNG, JPG, WebP, MP3, WAV, MP4', folder = 'IMAGES', links = {}, multiple = true, accept = 'image/*' }) {
  return raw(`
    <div class="dropzone" data-dropzone="${esc(id)}" data-folder="${esc(folder)}" data-links="${esc(JSON.stringify(links))}">
      <input type="file" hidden ${multiple ? 'multiple' : ''} accept="${esc(accept)}" data-drop-input="${esc(id)}">
      <span class="dropzone__icon">${icon('upload', 18)}</span>
      <b>${esc(label)}</b>
      <span>${esc(hint)}</span>
      <em>Files stay in this browser — nothing is uploaded anywhere.</em>
    </div>`);
}

export function wireDropzones(root) {
  root.querySelectorAll('[data-dropzone]').forEach((zone) => {
    const input = zone.querySelector('[data-drop-input]');
    const folder = zone.dataset.folder ?? 'IMAGES';
    let links = {};
    try { links = JSON.parse(zone.dataset.links ?? '{}'); } catch { links = {}; }

    const handle = async (files) => {
      const list = [...files];
      if (!list.length) return;
      zone.classList.add('is-busy');
      let count = 0;
      for (const file of list) {
        try {
          await ingestFile(file, { folder, links });
          count += 1;
        } catch (error) {
          toast(`Could not store ${file.name}: ${error.message}`, 'error');
        }
      }
      zone.classList.remove('is-busy');
      if (count) {
        toast(`${count} file${count === 1 ? '' : 's'} added to the asset library`, 'success');
        document.dispatchEvent(new CustomEvent('studio:rerender'));
      }
    };

    zone.addEventListener('click', (event) => {
      if (event.target.closest('input')) return;
      input?.click();
    });
    input?.addEventListener('change', () => { handle(input.files); input.value = ''; });
    zone.addEventListener('dragover', (event) => { event.preventDefault(); zone.classList.add('is-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
    zone.addEventListener('drop', (event) => {
      event.preventDefault();
      zone.classList.remove('is-over');
      handle(event.dataTransfer.files);
    });
  });
}

export async function removeAsset(assetId) {
  const p = project();
  const asset = p?.assets.find((a) => a.id === assetId);
  if (!asset) return;
  if (asset.storageId) {
    await deleteBlob(asset.storageId).catch(() => {});
    forgetBlobUrl(asset.storageId);
  }
  mutate((proj) => {
    proj.assets = proj.assets.filter((a) => a.id !== assetId);
    for (const series of proj.series) for (const season of series.seasons) for (const episode of season.episodes) {
      for (const scene of episode.scenes ?? []) {
        for (const shot of scene.shots ?? []) {
          if (shot.imageAssetId === assetId) shot.imageAssetId = null;
          if (shot.animationAssetId === assetId) shot.animationAssetId = null;
        }
      }
    }
    for (const c of proj.characters) {
      c.references = (c.references ?? []).filter((id) => id !== assetId);
      if (c.primaryReferenceId === assetId) c.primaryReferenceId = null;
    }
    for (const l of proj.locations) {
      l.references = (l.references ?? []).filter((id) => id !== assetId);
      if (l.primaryReferenceId === assetId) l.primaryReferenceId = null;
    }
  });
}

/* ------------------------------------------------------------------ pickers --- */

export function openAssetPicker({ title = 'Choose an image', onPick, folder = null }) {
  const p = project();
  const assets = (p?.assets ?? []).filter((a) => (folder ? a.folder === folder : true));
  return openModal({
    title,
    size: 'lg',
    render: () => `
      ${assets.length ? `<div class="grid grid--pickers">${assets.map((a) => `
        <button class="picker-tile" data-pick="${esc(a.id)}">
          <span class="picker-tile__art" data-thumb="${esc(a.id)}"></span>
          <span class="picker-tile__name">${esc(a.name)}</span>
          <span class="picker-tile__meta">${esc(a.folder)} · ${esc(formatBytes(a.size))}</span>
        </button>`).join('')}</div>`
        : `<p class="muted">The library is empty. Upload something in the Asset Library first.</p>`}
      <p class="muted" style="margin-top:12px;font-size:12px">Pick any stored image. Nothing is downloaded and nothing leaves this browser.</p>`,
    onMount: (api, root) => {
      hydrateThumbs(root);
      root.addEventListener('click', (event) => {
        const tile = event.target.closest('[data-pick]');
        if (!tile) return;
        onPick?.(tile.dataset.pick);
        api.close(tile.dataset.pick);
      });
    },
  });
}

/** A simple two-button dialog used by every "delete" path. */
export function confirmDelete({ title = 'Delete?', message, detail = '', confirmLabel = 'Delete', onConfirm }) {
  return openModal({
    title,
    size: 'sm',
    render: () => `
      <p class="modal__text">${esc(message)}</p>
      ${detail ? `<div class="callout callout--danger">${icon('alert', 15)}<div>${esc(detail)}</div></div>` : ''}
      <p class="muted" style="font-size:12px;margin-top:10px">This cannot be undone. Export a backup first if you need one.</p>`,
    onMount: (api, root) => {
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Cancel</button>
        <button class="btn btn--danger" data-ok>${esc(confirmLabel)}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(false));
      root.querySelector('[data-ok]').addEventListener('click', () => { onConfirm?.(); api.close(true); });
    },
  });
}

export { esc, raw, html, icon, field, formValues, toast, openModal };
