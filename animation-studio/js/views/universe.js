// Universe Builder — places, factions, rules, objects and events, nested.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { mutate, deleteLocation } from '../state.js';
import { makeWorldElement, uid } from '../model.js';
import { pageHead, card, btn, empty, confirmDelete, field, hydrateThumbs, openAssetPicker } from './_shared.js';
import { parseList } from '../utils.js';

const KINDS = ['Place', 'Faction', 'Rule', 'Object', 'Event', 'Technology', 'Species', 'Tradition'];

export default {
  async render(root, { project: p }) {
    const roots = p.worldElements.filter((w) => !w.parentId);
    const orphans = p.worldElements.filter((w) => w.parentId && !p.worldElements.some((x) => x.id === w.parentId));

    root.innerHTML = `
      ${pageHead({
        title: 'Universe Builder',
        sub: `${p.worldElements.length} elements · ${p.locations.length} locations · ${p.characters.length} characters in this world`,
        actions: btn('New element', { action: 'new', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="two-col two-col--wide-left">
        ${card({
          title: 'World map',
          sub: 'Nest elements under each other to describe your world.',
          flush: true,
          body: p.worldElements.length ? `
            <div class="tree">
              ${[...roots, ...orphans].map((node) => renderNode(p, node, 0)).join('')}
            </div>` : empty('The universe is empty', 'Add a place, a rule, a faction — anything the stories depend on.', btn('Add element', { action: 'new', variant: 'primary', size: 'sm' })),
        })}

        <div class="stack">
          ${card({
            title: 'By kind',
            body: `<ul class="kind-list">
              ${KINDS.map((kind) => {
                const count = p.worldElements.filter((w) => w.kind === kind).length;
                return `<li class="${count ? '' : 'is-empty'}"><span class="kind-list__dot kind-list__dot--${kind.toLowerCase()}"></span>${esc(kind)}<b>${count}</b></li>`;
              }).join('')}
            </ul>`,
          })}

          ${card({
            title: 'Locations in this world',
            flush: true,
            body: `<div class="mini-links">${p.locations.map((l) => `<a href="#/locations?location=${esc(l.id)}">${icon('pin', 13)}${esc(l.name)}</a>`).join('') || '<p class="muted" style="padding:12px">No locations yet.</p>'}</div>`,
          })}

          ${card({
            title: 'World-building prompt',
            sub: 'Descriptive text you can hand to a writer.',
            body: `
              <textarea class="input input--code" rows="7" readonly>${esc(buildWorldBrief(p))}</textarea>
              <div class="card__foot-inline">${btn('Copy brief', { action: 'copy-brief', variant: 'ghost', size: 'sm', iconName: 'copy' })}</div>`,
          })}
        </div>
      </div>`;

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;
      if (action === 'new') openElementForm(null, null);
      if (action === 'add-child') openElementForm(null, id);
      if (action === 'edit') openElementForm(p.worldElements.find((w) => w.id === id), null);
      if (action === 'delete') {
        const element = p.worldElements.find((w) => w.id === id);
        const children = p.worldElements.filter((w) => w.parentId === id);
        confirmDelete({
          title: `Delete “${element.name}”?`,
          message: children.length ? `${children.length} nested elements will be moved up a level, not deleted.` : 'Nothing else references this element.',
          onConfirm: () => {
            mutate((proj) => {
              proj.worldElements = proj.worldElements.filter((w) => w.id !== id);
              for (const w of proj.worldElements) if (w.parentId === id) w.parentId = element.parentId ?? null;
            });
            toast('Element deleted', 'success');
          },
        });
      }
      if (action === 'promote') {
        mutate((proj) => {
          const w = proj.worldElements.find((x) => x.id === id);
          if (!w) return false;
          w.parentId = proj.worldElements.find((x) => x.id === w.parentId)?.parentId ?? null;
          return true;
        });
      }
      if (action === 'attach-ref') openAssetPicker({
        title: 'Attach a reference image',
        onPick: (assetId) => mutate((proj) => {
          const w = proj.worldElements.find((x) => x.id === id);
          if (!w) return false;
          w.references = [...new Set([...(w.references ?? []), assetId])];
          return true;
        }),
      });
      if (action === 'copy-brief') {
        navigator.clipboard?.writeText(buildWorldBrief(p)).then(() => toast('World brief copied', 'success'));
      }
    });

    hydrateThumbs(root);
  },
};

function renderNode(p, node, depth) {
  const children = p.worldElements.filter((w) => w.parentId === node.id);
  const related = (node.relatedCharacterIds ?? []).map((id) => p.characters.find((c) => c.id === id)).filter(Boolean);
  return `
    <div class="tree-node" style="--depth:${depth}">
      <div class="tree-node__row">
        <span class="tree-node__kind tree-node__kind--${esc(node.kind.toLowerCase())}">${esc(node.kind)}</span>
        <div class="tree-node__main">
          <b>${esc(node.name)}</b>
          <span>${esc(node.description || 'No description')}</span>
          ${related.length ? `<div class="tree-node__chips">${related.map((c) => `<span class="mini-chip">${esc(c.name)}</span>`).join('')}</div>` : ''}
        </div>
        <div class="tree-node__actions">
          <button class="icon-btn" data-action="add-child" data-id="${esc(node.id)}" title="Add nested element">${icon('plus', 13)}</button>
          <button class="icon-btn" data-action="edit" data-id="${esc(node.id)}" title="Edit">${icon('edit', 13)}</button>
          ${node.parentId ? `<button class="icon-btn" data-action="promote" data-id="${esc(node.id)}" title="Move up a level">${icon('arrowLeft', 13)}</button>` : ''}
          <button class="icon-btn icon-btn--danger" data-action="delete" data-id="${esc(node.id)}" title="Delete">${icon('trash', 13)}</button>
        </div>
      </div>
      ${node.notes ? `<p class="tree-node__note">${esc(node.notes)}</p>` : ''}
      ${children.map((child) => renderNode(p, child, depth + 1)).join('')}
    </div>`;
}

function buildWorldBrief(p) {
  const lines = [`WORLD BRIEF — ${p.name}`, p.description, ''];
  const walk = (parentId, depth) => {
    for (const node of p.worldElements.filter((w) => (w.parentId ?? null) === parentId)) {
      lines.push(`${'  '.repeat(depth)}• [${node.kind}] ${node.name} — ${node.description || 'no description'}`);
      walk(node.id, depth + 1);
    }
  };
  walk(null, 0);
  if (p.locations.length) {
    lines.push('', 'LOCATIONS');
    for (const l of p.locations) lines.push(`• ${l.name} (${l.type}) — ${l.description || 'no description'}`);
  }
  if (p.characters.length) {
    lines.push('', 'CAST');
    for (const c of p.characters) lines.push(`• ${c.name} (${c.species || 'character'}) — ${c.personality || 'no description'}`);
  }
  return lines.join('\n');
}

function openElementForm(existing, parentId) {
  openModal({
    title: existing ? `Edit ${existing.name}` : 'New world element',
    size: 'md',
    render: () => `
      <form class="form-grid" data-world-form>
        ${field({ label: 'Name', name: 'name', value: existing?.name ?? '', required: true })}
        ${field({ label: 'Kind', name: 'kind', value: existing?.kind ?? 'Place', options: KINDS })}
        ${field({ label: 'Description', name: 'description', value: existing?.description ?? '', rows: 3 })}
        ${field({ label: 'Notes', name: 'notes', value: existing?.notes ?? '', rows: 2 })}
        ${field({ label: 'Related characters (comma separated names)', name: 'related', value: (existing?.relatedCharacterIds ?? []).length ? '' : '', placeholder: 'Ricky, Bob' })}
      </form>
      <p class="muted" style="font-size:12px;margin-top:8px">Related characters are matched by name against the existing cast.</p>`,
    onMount: (api, root, ) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>${existing ? 'Save' : 'Create'}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-world-form]'));
        if (!values.name.trim()) { toast('Element needs a name', 'error'); return; }
        mutate((proj) => {
          const names = parseList(values.related).map((n) => n.toLowerCase());
          const relatedIds = proj.characters.filter((c) => names.includes(c.name.toLowerCase())).map((c) => c.id);
          if (existing) {
            const w = proj.worldElements.find((x) => x.id === existing.id);
            if (!w) return false;
            Object.assign(w, { name: values.name.trim(), kind: values.kind, description: values.description, notes: values.notes });
            if (relatedIds.length) w.relatedCharacterIds = relatedIds;
            return true;
          }
          proj.worldElements.push(makeWorldElement({
            id: uid('wld'), name: values.name.trim(), kind: values.kind,
            description: values.description, notes: values.notes, parentId: parentId ?? null,
            relatedCharacterIds: relatedIds,
          }));
          return true;
        });
        api.close(true);
        toast(existing ? 'Element saved' : 'Element added', 'success');
      });
    },
  });
}
