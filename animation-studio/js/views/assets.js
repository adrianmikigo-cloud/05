// Asset Library — folder tree, uploads, metadata and safe deletion.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { mutate } from '../state.js';
import { uid } from '../model.js';
import { pageHead, card, btn, empty, field, hydrateThumbs, dropzone, wireDropzones, removeAsset, confirmDelete } from './_shared.js';
import { routeTo } from '../app.js';
import { blobUrl } from '../store.js';
import { formatBytes, formatDate, parseList } from '../utils.js';

export const FOLDERS = ['PROJECT', 'BRANDING', 'CHARACTERS', 'LOCATIONS', 'BACKGROUNDS', 'IMAGES', 'ANIMATIONS', 'AUDIO', 'THUMBNAILS', 'EXPORTS'];

export default {
  async render(root, { project: p, params }) {
    const folder = params.folder ?? 'ALL';
    const view = params.view ?? 'grid';
    const query = (params.q ?? '').toLowerCase();
    const kindFilter = params.kind ?? 'all';

    let assets = [...p.assets];
    if (folder !== 'ALL') assets = assets.filter((a) => a.folder === folder);
    if (kindFilter !== 'all') assets = assets.filter((a) => a.kind === kindFilter);
    if (query) assets = assets.filter((a) => a.name.toLowerCase().includes(query) || (a.tags ?? []).some((t) => t.toLowerCase().includes(query)));

    const counts = FOLDERS.reduce((acc, f) => ({ ...acc, [f]: p.assets.filter((a) => a.folder === f).length }), {});
    const totalSize = p.assets.reduce((n, a) => n + (a.size ?? 0), 0);

    root.innerHTML = `
      ${pageHead({
        title: 'Asset Library',
        sub: `${p.assets.length} assets · ${formatBytes(totalSize)} stored · files live in this browser only`,
        actions: btn('Upload', { action: 'upload', iconName: 'upload', variant: 'primary' }),
      })}

      <div class="assets-layout">
        <aside class="folders">
          <button class="folder ${folder === 'ALL' ? 'is-active' : ''}" data-folder="ALL">
            ${icon('archive', 14)}<span>All assets</span><b>${p.assets.length}</b>
          </button>
          ${FOLDERS.map((f) => `
            <button class="folder ${folder === f ? 'is-active' : ''}" data-folder="${f}">
              ${icon('folder', 14)}<span>${f}</span><b>${counts[f] ?? 0}</b>
            </button>`).join('')}
          <div class="folders__hint">
            <b>Folder scheme</b>
            <code>/PROJECT</code><code>/BRANDING</code><code>/CHARACTERS</code><code>/LOCATIONS</code><code>/BACKGROUNDS</code><code>/IMAGES</code><code>/ANIMATIONS</code><code>/AUDIO</code>
          </div>
        </aside>

        <div class="assets-main">
          <div class="assets-bar">
            <label class="search search--inline">
              ${icon('search', 13)}
              <input type="search" placeholder="Filter by name or tag…" value="${esc(params.q ?? '')}" data-asset-search>
            </label>
            <select class="input input--inline" data-kind-filter>
              ${[['all', 'All kinds'], ['image', 'Images'], ['audio', 'Audio'], ['video', 'Video'], ['file', 'Other']].map(([v, l]) => `<option value="${v}" ${kindFilter === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
            <div class="segmented segmented--small">
              <button type="button" class="${view === 'grid' ? 'is-active' : ''}" data-view="grid">${icon('grid', 13)}</button>
              <button type="button" class="${view === 'list' ? 'is-active' : ''}" data-view="list">${icon('list', 13)}</button>
            </div>
          </div>

          ${assets.length ? (view === 'grid' ? `
            <div class="asset-grid">
              ${assets.map((a) => `
                <figure class="asset ${a.kind === 'image' ? '' : 'asset--file'}">
                  <button class="asset__art" data-action="preview" data-asset="${esc(a.id)}">
                    <span data-thumb="${esc(a.id)}">
                      ${a.kind !== 'image' ? `<span class="asset__filetype">${icon(a.kind === 'audio' ? 'music' : a.kind === 'video' ? 'film' : 'archive', 22)}<em>${esc(a.kind)}</em></span>` : ''}
                    </span>
                    ${a.favorite ? `<span class="asset__fav">${icon('star', 11)}</span>` : ''}
                  </button>
                  <figcaption>
                    <b>${esc(a.name)}</b>
                    <span>${esc(a.folder)} · ${formatBytes(a.size)}</span>
                    <div class="asset__actions">
                      <button class="icon-btn icon-btn--tiny" data-action="edit" data-asset="${esc(a.id)}" title="Edit">${icon('edit', 12)}</button>
                      <button class="icon-btn icon-btn--tiny" data-action="favorite" data-asset="${esc(a.id)}" title="Favourite">${icon('star', 12)}</button>
                      <button class="icon-btn icon-btn--tiny icon-btn--danger" data-action="delete" data-asset="${esc(a.id)}" title="Delete">${icon('trash', 12)}</button>
                    </div>
                  </figcaption>
                </figure>`).join('')}
            </div>` : `
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th></th><th>Name</th><th>Kind</th><th>Folder</th><th>Size</th><th>Tags</th><th>Added</th><th></th></tr></thead>
                <tbody>
                  ${assets.map((a) => `
                    <tr>
                      <td><span class="table-thumb" data-thumb="${esc(a.id)}">${a.kind !== 'image' ? icon('music', 12) : ''}</span></td>
                      <td><b>${esc(a.name)}</b></td>
                      <td>${esc(a.kind)}</td>
                      <td>${esc(a.folder)}</td>
                      <td>${formatBytes(a.size)}</td>
                      <td>${(a.tags ?? []).map((t) => `<span class="mini-chip">${esc(t)}</span>`).join(' ') || '—'}</td>
                      <td>${esc(formatDate(a.createdAt))}</td>
                      <td class="row-actions">
                        <button class="icon-btn icon-btn--tiny" data-action="edit" data-asset="${esc(a.id)}">${icon('edit', 12)}</button>
                        <button class="icon-btn icon-btn--tiny icon-btn--danger" data-action="delete" data-asset="${esc(a.id)}">${icon('trash', 12)}</button>
                      </td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>`) : empty('Nothing here', folder === 'ALL' ? 'Upload your first file — it never leaves this browser.' : `The ${folder} folder is empty.`, dropzone({ id: 'assets-empty', label: 'Drop files', folder: folder === 'ALL' ? 'IMAGES' : folder }))}
        </div>
      </div>`;

    hydrateThumbs(root);
    wireDropzones(root);

    let searchTimer = null;
    root.querySelector('[data-asset-search]')?.addEventListener('input', (event) => {
      clearTimeout(searchTimer);
      const value = event.target.value;
      searchTimer = setTimeout(() => routeTo('assets', { folder, view, kind: kindFilter, ...(value ? { q: value } : {}) }), 260);
    });

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-kind-filter]')) routeTo('assets', { folder, view, kind: event.target.value });
      const folderSelect = event.target.closest('[data-asset-folder]');
      if (folderSelect) {
        mutate((proj) => {
          const asset = proj.assets.find((a) => a.id === folderSelect.dataset.assetFolder);
          if (!asset) return false;
          asset.folder = folderSelect.value;
          return true;
        }, { silent: true });
        toast('Asset moved', 'success', 1400);
      }
    });

    root.addEventListener('click', (event) => {
      const folderBtn = event.target.closest('[data-folder]');
      if (folderBtn) { routeTo('assets', { folder: folderBtn.dataset.folder, view }); return; }
      const viewBtn = event.target.closest('[data-view]');
      if (viewBtn) { routeTo('assets', { folder, view: viewBtn.dataset.view, kind: kindFilter }); return; }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const asset = p.assets.find((a) => a.id === actionEl.dataset.asset);

      if (action === 'upload') {
        openModal({
          title: 'Upload to the library',
          size: 'md',
          render: () => `
            <label class="field"><span class="field__label">Folder</span>
              <select class="input" data-upload-folder>${FOLDERS.map((f) => `<option value="${f}" ${f === folder ? 'selected' : ''}>${f}</option>`).join('')}</select>
            </label>
            ${dropzone({ id: 'modal-upload', label: 'Drop files or click to choose', folder: folder === 'ALL' ? 'IMAGES' : folder })}`,
          onMount: (api, modalRoot) => {
            wireDropzones(modalRoot);
            api.setFooter(`<button class="btn btn--ghost" data-close>Close</button>`);
            modalRoot.querySelector('[data-close]').addEventListener('click', () => api.close(null));
          },
        });
      }
      if (!asset) return;
      if (action === 'preview') openPreview(asset);
      if (action === 'edit') openAssetForm(asset);
      if (action === 'favorite') {
        mutate((proj) => {
          const target = proj.assets.find((a) => a.id === asset.id);
          if (!target) return false;
          target.favorite = !target.favorite;
          return true;
        });
      }
      if (action === 'delete') {
        const used = findUsage(p, asset.id);
        confirmDelete({
          title: `Delete “${asset.name}”?`,
          message: 'The file is removed from this browser and cannot be recovered.',
          detail: used.length ? used.join(' ') : 'This asset is not referenced anywhere in the project.',
          onConfirm: async () => { await removeAsset(asset.id); toast('Asset deleted', 'success'); routeTo('assets', { folder }); },
        });
      }
    });
  },
};

function findUsage(p, assetId) {
  const used = [];
  for (const series of p.series) for (const season of series.seasons) for (const episode of season.episodes) {
    for (const scene of episode.scenes ?? []) {
      for (const shot of scene.shots ?? []) {
        if (shot.imageAssetId === assetId) used.push(`Shot ${shot.number} in ${scene.name} uses it as a frame.`);
        if (shot.animationAssetId === assetId) used.push(`Shot ${shot.number} in ${scene.name} uses it as animation.`);
      }
      if ((scene.audio?.dialogue ?? []).some((l) => l.assetId === assetId)) used.push(`A dialogue line in ${scene.name} uses it.`);
    }
    if (episode.thumbnail === assetId) used.push(`${episode.name} uses it as the thumbnail.`);
  }
  for (const c of p.characters) if (c.primaryReferenceId === assetId) used.push(`${c.name} uses it as the primary reference.`);
  for (const l of p.locations) if (l.primaryReferenceId === assetId) used.push(`${l.name} uses it as the master plate.`);
  return used;
}

function openPreview(asset) {
  openModal({
    title: asset.name,
    size: 'lg',
    render: () => `
      <div class="asset-preview">
        ${asset.kind === 'image'
          ? `<span class="asset-preview__image" data-preview="${esc(asset.id)}"></span>`
          : asset.kind === 'audio'
            ? `<audio controls class="asset-preview__audio" data-audio="${esc(asset.id)}"></audio>`
            : `<div class="asset-preview__file">${icon('archive', 26)}<p>${esc(asset.mime || asset.kind)}</p><span class="muted">${formatBytes(asset.size)}</span></div>`}
        <dl class="defs">
          <div class="def"><dt>Folder</dt><dd>${esc(asset.folder)}</dd></div>
          <div class="def"><dt>Kind</dt><dd>${esc(asset.kind)} · ${esc(asset.mime || 'unknown')}</dd></div>
          <div class="def"><dt>Size</dt><dd>${formatBytes(asset.size)}</dd></div>
          <div class="def"><dt>License</dt><dd>${esc(asset.license || 'not set')}</dd></div>
          <div class="def"><dt>Tags</dt><dd>${(asset.tags ?? []).join(', ') || '—'}</dd></div>
          <div class="def"><dt>Added</dt><dd>${esc(formatDate(asset.createdAt))}</dd></div>
        </dl>
      </div>`,
    onMount: async (api, root) => {
      const url = asset.dataUrl || await blobUrl(asset.storageId);
      const image = root.querySelector('[data-preview]');
      if (image && url) image.innerHTML = `<img src="${url}" alt="${esc(asset.name)}">`;
      const audio = root.querySelector('[data-audio]');
      if (audio && url) audio.src = url;
      api.setFooter(`<button class="btn btn--ghost" data-close>Close</button>`);
      root.querySelector('[data-close]').addEventListener('click', () => api.close(null));
    },
  });
}

function openAssetForm(asset) {
  openModal({
    title: 'Asset details',
    size: 'md',
    render: () => `
      <form class="form-grid" data-asset-form>
        ${field({ label: 'Name', name: 'name', value: asset.name })}
        ${field({ label: 'Folder', name: 'folder', value: asset.folder, options: FOLDERS })}
        ${field({ label: 'Tags', name: 'tags', value: (asset.tags ?? []).join(', '), attrs: 'class="span-2"' })}
        ${field({ label: 'License', name: 'license', value: asset.license ?? '', attrs: 'class="span-2"', placeholder: 'Original, royalty-free, CC BY…' })}
        ${field({ label: 'Description', name: 'description', value: asset.description, rows: 2, attrs: 'class="span-2"' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-asset-form]'));
        mutate((proj) => {
          const target = proj.assets.find((a) => a.id === asset.id);
          if (!target) return false;
          target.name = values.name.trim() || target.name;
          target.folder = values.folder;
          target.tags = parseList(values.tags);
          target.license = values.license;
          target.description = values.description;
          return true;
        });
        api.close(true);
        toast('Asset updated', 'success');
      });
    },
  });
}

export { removeAsset, uid };
