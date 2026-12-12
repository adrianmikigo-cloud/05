// Location Studio — the visual rules for every place a scene can happen.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { mutate, deleteLocation } from '../state.js';
import { locationById, makeLocation, locationUsage } from '../model.js';
import { uid } from '../model.js';
import { pageHead, card, btn, empty, confirmDelete, field, hydrateThumbs, dropzone, wireDropzones, openAssetPicker } from './_shared.js';
import { routeTo } from '../app.js';

const TYPES = ['Interior', 'Exterior', 'Mixed'];
const TIMES = ['day', 'dusk', 'night', 'dawn', 'variable'];

export default {
  async render(root, { project: p, params }) {
    const selected = params.location ? locationById(p, params.location) : p.locations[0];
    const usage = selected ? locationUsage(p, selected.id) : [];

    root.innerHTML = `
      ${pageHead({
        title: 'Location Studio',
        sub: `${p.locations.length} locations · ${p.series.reduce((n, s) => n + s.seasons.reduce((m, se) => m + se.episodes.reduce((k, e) => k + e.scenes.filter((sc) => sc.locationId).length, 0), 0), 0)} scenes placed`,
        actions: btn('New location', { action: 'new', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="loc-layout">
        <aside class="loc-list">
          ${p.locations.map((loc) => {
            const uses = locationUsage(p, loc.id).length;
            return `
              <button class="loc-item ${selected?.id === loc.id ? 'is-active' : ''}" data-location="${esc(loc.id)}">
                <span class="loc-item__art" data-thumb="${esc(loc.primaryReferenceId ?? '')}">${!loc.primaryReferenceId ? icon('pin', 14) : ''}</span>
                <span class="loc-item__body"><b>${esc(loc.name)}</b><span>${esc(loc.type)} · ${uses} scene${uses === 1 ? '' : 's'}</span></span>
              </button>`;
          }).join('') || empty('No locations', 'Add the places your stories happen in.', btn('Add location', { action: 'new', variant: 'primary', size: 'sm' }))}
        </aside>

        <div class="loc-detail">
          ${selected ? renderLocation(p, selected, usage) : ''}
        </div>
      </div>`;

    hydrateThumbs(root);
    if (selected) wireDropzones(root);

    root.addEventListener('click', (event) => {
      const item = event.target.closest('[data-location]');
      if (item && !event.target.closest('[data-action]')) { routeTo('locations', { location: item.dataset.location }); return; }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === 'new') { openLocationForm(null); return; }
      if (!selected) return;
      if (action === 'edit') openLocationForm(selected);
      if (action === 'save') {
        const forms = [...root.querySelectorAll('[data-loc-form]')];
        const values = forms.reduce((acc, form) => ({ ...acc, ...formValues(form) }), {});
        mutate((proj) => {
          const l = proj.locations.find((x) => x.id === selected.id);
          if (!l) return false;
          for (const [key, value] of Object.entries(values)) {
            if (['interior'].includes(key)) l[key] = value === 'true' || value === true;
            else if (key in l) l[key] = value;
          }
          return true;
        });
        toast('Location saved', 'success');
      }
      if (action === 'delete') {
        confirmDelete({
          title: `Delete ${selected.name}?`,
          message: `${usage.length} scene${usage.length === 1 ? '' : 's'} use this location and will lose it.`,
          onConfirm: () => { deleteLocation(selected.id); toast('Location deleted', 'success'); routeTo('locations'); },
        });
      }
      if (action === 'set-primary' || action === 'add-reference') {
        openAssetPicker({
          title: `Reference for ${selected.name}`,
          onPick: (assetId) => {
            mutate((proj) => {
              const l = proj.locations.find((x) => x.id === selected.id);
              if (!l) return false;
              if (!l.references.includes(assetId)) l.references.push(assetId);
              if (action === 'set-primary' || !l.primaryReferenceId) l.primaryReferenceId = assetId;
              return true;
            });
            toast('Reference attached', 'success', 1500);
          },
        });
      }
      if (action === 'build-prompt') {
        const usageCount = usage.length;
        const prompt = `${p.style}. ${selected.name} — ${selected.type.toLowerCase()}, ${selected.timeOfDay} lighting. ${selected.description} Architecture: ${selected.architecture}. Key objects: ${selected.objects}. Palette: ${selected.colors}. Layout: ${selected.layout}. No characters, no text, no logos.`;
        mutate((proj) => {
          proj.promptHistory.unshift({ id: uid('history'), at: new Date().toISOString(), kind: 'image', label: `${selected.name} — background plate`, text: prompt });
          proj.promptHistory = proj.promptHistory.slice(0, 60);
        });
        navigator.clipboard?.writeText(prompt).then(() => toast('Background prompt copied and saved to prompt history', 'success'));
        void usageCount;
      }
    });
  },
};

function renderLocation(p, loc, usage) {
  const references = (loc.references ?? []).map((id) => p.assets.find((a) => a.id === id)).filter(Boolean);
  return `
    <div class="loc-banner" data-thumb="${esc(loc.primaryReferenceId ?? '')}">
      ${!loc.primaryReferenceId ? `<span class="loc-banner__empty">${icon('pin', 22)}<em>No master plate yet</em></span>` : ''}
      <div class="loc-banner__overlay">
        <div>
          <h2>${esc(loc.name)}</h2>
          <p>${esc(loc.type)} · ${esc(loc.timeOfDay)} · ${usage.length} scene${usage.length === 1 ? '' : 's'}</p>
        </div>
        <div class="loc-banner__actions">
          ${btn('Edit', { action: 'edit', variant: 'ghost', size: 'sm', iconName: 'edit' })}
          ${btn('Background prompt', { action: 'build-prompt', variant: 'primary', size: 'sm', iconName: 'wand' })}
          <button class="icon-btn icon-btn--danger" data-action="delete" title="Delete location">${icon('trash', 14)}</button>
        </div>
      </div>
    </div>

    <div class="two-col">
      <div class="stack">
        ${card({
          title: 'Description & continuity',
          body: `
            <form class="form-grid" data-loc-form>
              ${field({ label: 'Description', name: 'description', value: loc.description, rows: 3 })}
              ${field({ label: 'Architecture', name: 'architecture', value: loc.architecture, rows: 2 })}
              ${field({ label: 'Key objects', name: 'objects', value: loc.objects, rows: 2 })}
              ${field({ label: 'Layout rules', name: 'layout', value: loc.layout, rows: 2, hint: 'Where the camera sits and what must stay visible.' })}
              ${field({ label: 'Camera viewpoints', name: 'viewpoints', value: loc.viewpoints, rows: 2 })}
              ${field({ label: 'Continuity notes', name: 'continuity', value: loc.continuity, rows: 2 })}
            </form>
            <div class="card__foot-inline">${btn('Save location', { action: 'save', variant: 'primary', size: 'sm' })}</div>`,
        })}

        ${card({
          title: 'Scene index',
          sub: 'Every scene that uses this location.',
          flush: true,
          body: usage.length ? `
            <div class="usage-list">
              ${usage.map((u) => `
                <a class="usage-row" href="#/scene-manager?scene=${esc(u.scene.id)}">
                  <span class="usage-row__ep">EP${String(u.episode.number).padStart(2, '0')}</span>
                  <span class="usage-row__name">${esc(u.scene.name)}</span>
                  <span class="usage-row__time">${esc(u.scene.continuity ? u.scene.continuity.split('.')[0] : '—')}</span>
                  ${icon('chevron', 12)}
                </a>`).join('')}
            </div>` : `<p class="muted" style="padding:14px">Not used in any scene yet.</p>`,
        })}
      </div>

      <div class="stack">
        ${card({
          title: 'Look & light',
          body: `
            <form class="form-grid form-grid--dense" data-loc-form>
              ${field({ label: 'Type', name: 'type', value: loc.type, options: TYPES })}
              ${field({ label: 'Time of day', name: 'timeOfDay', value: loc.timeOfDay, options: TIMES })}
              ${field({ label: 'Lighting', name: 'lighting', value: loc.lighting, rows: 2 })}
              ${field({ label: 'Palette', name: 'colors', value: loc.colors, rows: 2 })}
            </form>
            <div class="card__foot-inline">${btn('Save look', { action: 'save', variant: 'ghost', size: 'sm' })}</div>`,
        })}

        ${card({
          title: 'References',
          actions: btn('Pick', { action: 'add-reference', variant: 'ghost', size: 'sm', iconName: 'plus' }),
          body: `
            ${references.length ? `<div class="ref-grid">${references.map((a) => `
              <figure class="ref-tile ${a.id === loc.primaryReferenceId ? 'is-primary' : ''}">
                <span class="ref-tile__art" data-thumb="${esc(a.id)}"></span>
                <figcaption><span>${esc(a.name)}</span></figcaption>
              </figure>`).join('')}</div>` : `<p class="muted">No reference plates yet.</p>`}
            ${dropzone({ id: 'loc-refs', label: 'Upload background plates', hint: 'PNG / JPG', folder: 'BACKGROUNDS', links: { locationId: loc.id } })}`,
        })}
      </div>
    </div>`;
}

function openLocationForm(existing) {
  openModal({
    title: existing ? `Edit ${existing.name}` : 'New location',
    size: 'md',
    render: () => `
      <form class="form-grid" data-new-loc>
        ${field({ label: 'Name', name: 'name', value: existing?.name ?? '', required: true })}
        ${field({ label: 'Type', name: 'type', value: existing?.type ?? 'Interior', options: TYPES })}
        ${field({ label: 'Time of day', name: 'timeOfDay', value: existing?.timeOfDay ?? 'day', options: TIMES })}
        ${field({ label: 'Description', name: 'description', value: existing?.description ?? '', rows: 3 })}
        ${field({ label: 'Lighting', name: 'lighting', value: existing?.lighting ?? '', rows: 2 })}
        ${field({ label: 'Palette', name: 'colors', value: existing?.colors ?? '', rows: 2 })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>${existing ? 'Save' : 'Create'}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-new-loc]'));
        if (!values.name.trim()) { toast('Location needs a name', 'error'); return; }
        if (existing) {
          mutate((proj) => {
            const l = proj.locations.find((x) => x.id === existing.id);
            if (!l) return false;
            Object.assign(l, values);
            return true;
          });
          api.close(true);
          toast('Location updated', 'success');
          routeTo('locations', { location: existing.id });
        } else {
          const created = mutate((proj) => {
            const loc = makeLocation({ id: uid('loc'), ...values });
            proj.locations.push(loc);
            return loc;
          });
          api.close(created);
          toast('Location created', 'success');
          if (created) routeTo('locations', { location: created.id });
        }
      });
    },
  });
}
