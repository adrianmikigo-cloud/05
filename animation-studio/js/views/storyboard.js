// Storyboard Studio — panel counts, shot sheets and start/end frame planning.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { allEpisodes, findEpisode, findScene, makeShot, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { pageHead, card, btn, empty, field, hydrateThumbs, openAssetPicker, dropzone, wireDropzones } from './_shared.js';
import { routeTo } from '../app.js';
import { formatDuration } from '../utils.js';

const LAYOUTS = [2, 4, 6, 8, 12];
const SHOT_SIZES = ['Extreme wide shot', 'Wide shot', 'Medium wide shot', 'Medium shot', 'Medium close-up', 'Close-up', 'Extreme close-up', 'Insert shot'];
const ANGLES = ['Eye level', 'Low angle', 'High angle', 'Overhead', 'Dutch angle', 'Over-the-shoulder', 'Point of view'];

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const selected = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const layout = Number(params.layout ?? p.settings?.storyboardLayout ?? 6);
    const sceneFilter = params.scene ? params.scene : 'all';
    const scenes = selected?.scenes ?? [];
    const visibleScenes = sceneFilter === 'all' ? scenes : scenes.filter((s) => s.id === sceneFilter);
    const shots = visibleScenes.flatMap((scene) => scene.shots.map((shot) => ({ scene, shot })));

    root.innerHTML = `
      ${pageHead({
        title: 'Storyboard Studio',
        sub: 'Panels, shot sizes and camera angles. Each panel holds its own frame assets.',
        actions: selected ? `${btn('Add shot', { action: 'add-shot', iconName: 'plus', variant: 'primary' })}` : '',
      })}

      <div class="board-bar">
        <label class="field field--inline">
          <span class="field__label">Episode</span>
          <select class="input input--inline" data-episode-select>
            ${episodes.map((ep) => `<option value="${esc(ep.id)}" ${ep.id === selected?.id ? 'selected' : ''}>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</option>`).join('')}
          </select>
        </label>
        <label class="field field--inline">
          <span class="field__label">Scene</span>
          <select class="input input--inline" data-scene-select>
            <option value="all" ${sceneFilter === 'all' ? 'selected' : ''}>All scenes</option>
            ${scenes.map((s) => `<option value="${esc(s.id)}" ${s.id === sceneFilter ? 'selected' : ''}>${String(s.number).padStart(2, '0')} · ${esc(s.name)}</option>`).join('')}
          </select>
        </label>
        <div class="field field--inline">
          <span class="field__label">Panels</span>
          <div class="segmented segmented--small">
            ${LAYOUTS.map((n) => `<button type="button" class="${n === layout ? 'is-active' : ''}" data-layout="${n}">${n}</button>`).join('')}
          </div>
        </div>
        <div class="board-bar__stats">
          <span>${shots.length} shots</span>
          <span>${formatDuration(shots.reduce((n, x) => n + (Number(x.shot.duration) || 0), 0))}</span>
        </div>
      </div>

      ${shots.length ? `
        <div class="board board--${layout}">
          ${shots.map(({ scene, shot }, index) => renderPanel(p, scene, shot, index, layout)).join('')}
        </div>`
        : empty('No storyboard panels', selected ? 'Add the first shot for this episode.' : 'Create an episode first.', selected ? btn('Add shot', { action: 'add-shot', variant: 'primary', size: 'sm' }) : '')}

      ${selected ? `
        <div class="two-col" style="margin-top:20px">
          ${card({
            title: 'Shot list',
            flush: true,
            body: shots.length ? `
              <div class="table-wrap">
                <table class="table table--dense">
                  <thead><tr><th>#</th><th>Scene</th><th>Size / angle</th><th>Action</th><th>Dialogue</th><th>Dur</th><th></th></tr></thead>
                  <tbody>
                    ${shots.map(({ scene, shot }) => `
                      <tr>
                        <td class="mono">${String(shot.number).padStart(2, '0')}</td>
                        <td>${esc(scene.name)}</td>
                        <td>${esc(shot.shotSize)}<span class="muted block">${esc(shot.cameraAngle)}</span></td>
                        <td>${esc(shot.action || shot.description || '—')}</td>
                        <td>${esc(shot.dialogue || '—')}</td>
                        <td>${shot.duration}s</td>
                        <td><button class="icon-btn" data-action="edit-shot" data-scene="${esc(scene.id)}" data-shot="${esc(shot.id)}" title="Edit shot">${icon('edit', 13)}</button></td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>` : `<p class="muted" style="padding:14px">No shots yet.</p>`,
          })}
          ${card({
            title: 'Board settings',
            body: `
              <div class="callout callout--info">${icon('info', 15)}<div>Panel count is a view preference. It is stored per project so a director's board opens the same way next time.</div></div>
              <div class="field-row" style="margin-top:12px">
                ${btn('Export shot list CSV', { action: 'export-csv', variant: 'ghost', size: 'sm', iconName: 'download' })}
                ${btn('Open animation studio', { action: 'to-anim', variant: 'ghost', size: 'sm', iconName: 'motion' })}
              </div>`,
          })}
        </div>` : ''}`;

    hydrateThumbs(root);
    if (selected) wireDropzones(root);

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) routeTo('storyboard', { episode: event.target.value, layout });
      if (event.target.matches('[data-scene-select]')) routeTo('storyboard', { episode: selected?.id ?? '', scene: event.target.value, layout });
      const upload = event.target.closest('[data-panel-upload]');
      if (upload) void upload;
    });

    root.addEventListener('click', async (event) => {
      const layoutBtn = event.target.closest('[data-layout]');
      if (layoutBtn) {
        routeTo('storyboard', { episode: selected?.id ?? '', layout: layoutBtn.dataset.layout, ...(sceneFilter !== 'all' ? { scene: sceneFilter } : {}) });
        return;
      }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const sceneId = actionEl.dataset.scene;
      const shotId = actionEl.dataset.shot;

      if (action === 'add-shot' && selected) {
        const targetScene = sceneFilter !== 'all' ? sceneFilter : (scenes[0]?.id ?? null);
        if (!targetScene) { toast('Add a scene before adding shots', 'error'); return; }
        mutate((proj) => {
          const found = findScene(proj, targetScene);
          if (!found) return false;
          found.scene.shots.push(makeShot({ number: found.scene.shots.length + 1, description: 'New shot' }));
          return true;
        });
        toast('Shot added', 'success', 1500);
      }
      if (action === 'edit-shot') openShotForm(p, sceneId, shotId);
      if (action === 'set-frame') {
        openAssetPicker({
          title: 'Choose the panel frame',
          onPick: (assetId) => {
            mutate((proj) => {
              const found = findScene(proj, sceneId);
              const shot = found?.scene.shots.find((s) => s.id === shotId);
              if (!shot) return false;
              shot.imageAssetId = assetId;
              return true;
            });
            toast('Panel frame attached', 'success', 1500);
          },
        });
      }
      if (action === 'delete-shot') {
        mutate((proj) => {
          const found = findScene(proj, sceneId);
          if (!found) return false;
          found.scene.shots = found.scene.shots.filter((s) => s.id !== shotId);
          found.scene.shots.forEach((s, i) => { s.number = i + 1; });
          return true;
        });
        toast('Shot removed', 'success', 1500);
      }
      if (action === 'export-csv' && selected) {
        const { toCsv, download } = await import('../utils.js');
        const rows = [['Scene #', 'Scene', 'Shot #', 'Shot size', 'Angle', 'Action', 'Dialogue', 'SFX', 'Duration (s)']];
        for (const scene of scenes) for (const shot of scene.shots) {
          rows.push([scene.number, scene.name, shot.number, shot.shotSize, shot.cameraAngle, shot.action || shot.description, shot.dialogue, shot.sfx, shot.duration]);
        }
        download(`storyboard-${selected.number}.csv`, toCsv(rows), 'text/csv');
        toast('Shot list exported', 'success');
      }
      if (action === 'to-anim') routeTo('animation', { episode: selected?.id ?? '' });
    });
  },
};

function renderPanel(p, scene, shot, index, layout) {
  const sizeClass = layout >= 8 ? 'panel--small' : '';
  const location = p.locations.find((l) => l.id === scene.locationId);
  return `
    <article class="panel ${sizeClass} ${shot.approved ? 'is-approved' : ''}">
      <header class="panel__head">
        <span class="panel__num">${String(index + 1).padStart(2, '0')}</span>
        <span class="panel__scene">${esc(scene.name)}</span>
        ${shot.approved ? `<span class="panel__ok">${icon('check', 11)}</span>` : ''}
      </header>
      <button class="panel__frame" data-action="set-frame" data-scene="${esc(scene.id)}" data-shot="${esc(shot.id)}">
        <span data-thumb="${esc(shot.imageAssetId ?? '')}">
          ${!shot.imageAssetId ? `
            <span class="panel__placeholder">
              ${icon('image', 16)}
              <em>${esc(shot.shotSize)}</em>
              <small>click to attach frame</small>
            </span>` : ''}
        </span>
      </button>
      <div class="panel__meta">
        <span class="panel__tag">${esc(shot.shotSize)}</span>
        <span class="panel__tag panel__tag--muted">${esc(shot.cameraAngle)}</span>
        <span class="panel__dur">${shot.duration}s</span>
      </div>
      <p class="panel__action">${esc(shot.action || shot.description || 'No action described')}</p>
      ${shot.dialogue ? `<p class="panel__dialogue">${esc(shot.dialogue)}</p>` : ''}
      ${layout <= 6 ? `<p class="panel__loc">${icon('pin', 11)}${esc(location?.name ?? 'No location')}</p>` : ''}
      <footer class="panel__foot">
        <button class="icon-btn icon-btn--tiny" data-action="edit-shot" data-scene="${esc(scene.id)}" data-shot="${esc(shot.id)}" title="Edit shot">${icon('edit', 12)}</button>
        <button class="icon-btn icon-btn--tiny icon-btn--danger" data-action="delete-shot" data-scene="${esc(scene.id)}" data-shot="${esc(shot.id)}" title="Delete shot">${icon('trash', 12)}</button>
      </footer>
    </article>`;
}

export function openShotForm(p, sceneId, shotId) {
  const found = findScene(p, sceneId);
  const shot = found?.scene.shots.find((s) => s.id === shotId);
  if (!shot) return;
  const castOptions = p.characters.map((c) => ({ value: c.id, label: c.name }));
  openModal({
    title: `Shot ${String(shot.number).padStart(2, '0')} — ${found.scene.name}`,
    size: 'lg',
    render: () => `
      <form class="form-grid form-grid--two" data-shot-form>
        ${field({ label: 'Description', name: 'description', value: shot.description, rows: 2, attrs: 'class="span-2"' })}
        ${field({ label: 'Shot size', name: 'shotSize', value: shot.shotSize, options: SHOT_SIZES })}
        ${field({ label: 'Camera angle', name: 'cameraAngle', value: shot.cameraAngle, options: ANGLES })}
        ${field({ label: 'Action', name: 'action', value: shot.action, rows: 2 })}
        ${field({ label: 'Expression', name: 'expression', value: shot.expression, rows: 2 })}
        ${field({ label: 'Dialogue', name: 'dialogue', value: shot.dialogue, rows: 2, placeholder: 'NAME: line' })}
        ${field({ label: 'SFX', name: 'sfx', value: shot.sfx })}
        ${field({ label: 'Duration (seconds)', name: 'duration', value: shot.duration, type: 'number' })}
        ${field({ label: 'Characters in shot', name: 'characterIds', value: '', options: [{ value: '', label: '— none —' }, ...castOptions] })}
        ${field({ label: 'Image prompt', name: 'imagePrompt', value: shot.imagePrompt, rows: 3, attrs: 'class="span-2"' })}
        ${field({ label: 'Animation notes', name: 'animationNotes', value: shot.animationNotes, rows: 2, attrs: 'class="span-2"' })}
      </form>
      <label class="check-row" style="margin-top:10px">
        <input type="checkbox" name="approved" ${shot.approved ? 'checked' : ''}> Mark this panel as approved
      </label>`,
    onMount: (api, root) => {
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Cancel</button>
        <button class="btn btn--primary" data-ok>Save shot</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-shot-form]'));
        const approved = root.querySelector('[name="approved"]').checked;
        mutate((proj) => {
          const scene = findScene(proj, sceneId)?.scene;
          const target = scene?.shots.find((s) => s.id === shotId);
          if (!target) return false;
          Object.assign(target, {
            description: values.description,
            shotSize: values.shotSize,
            cameraAngle: values.cameraAngle,
            action: values.action,
            expression: values.expression,
            dialogue: values.dialogue,
            sfx: values.sfx,
            duration: Number(values.duration) || 3,
            imagePrompt: values.imagePrompt,
            animationNotes: values.animationNotes,
            approved,
          });
          if (values.characterIds) target.characterIds = [...new Set([...target.characterIds, values.characterIds])];
          return true;
        });
        api.close(true);
        toast('Shot saved', 'success');
      });
    },
  });
}
