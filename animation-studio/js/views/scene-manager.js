// Scene Manager — the pipeline board. Thirteen statuses, cast, location,
// dialogue, and jump-off points into every downstream module.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import {
  allEpisodes, findEpisode, findScene, SCENE_STATUS, SCENE_STATUS_LABEL, STATUS_TONE, episodeProgress, focusEpisode,
} from '../model.js';
import { mutate, deleteScene } from '../state.js';
import { pageHead, card, btn, empty, confirmDelete, field, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';
import { formatDuration } from '../utils.js';

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const selectedEpisode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const scenes = selectedEpisode?.scenes ?? [];
    const focused = params.scene ? scenes.find((s) => s.id === params.scene) : scenes[0];
    const filter = params.status ?? 'all';
    const visible = filter === 'all' ? scenes : scenes.filter((s) => s.status === filter);
    const counts = SCENE_STATUS.reduce((acc, s) => ({ ...acc, [s]: scenes.filter((sc) => sc.status === s).length }), {});

    root.innerHTML = `
      ${pageHead({
        title: 'Scene Manager',
        sub: selectedEpisode ? `EP${String(selectedEpisode.number).padStart(2, '0')} · ${selectedEpisode.name} · ${scenes.length} scenes · ${episodeProgress(selectedEpisode)}% ready` : 'No episodes yet',
        actions: `${btn('Add scene', { action: 'add-scene', iconName: 'plus', variant: 'ghost' })}
                  ${btn('Open as board', { action: 'board', iconName: 'clapper', variant: 'primary' })}`,
      })}

      <div class="pipeline">
        ${SCENE_STATUS.map((status) => `
          <button class="pipeline__step ${filter === status ? 'is-active' : ''} ${counts[status] ? 'is-filled' : ''}" data-filter="${status}" title="${esc(SCENE_STATUS_LABEL[status])}">
            <span class="pipeline__count">${counts[status]}</span>
            <span class="pipeline__label">${esc(SCENE_STATUS_LABEL[status])}</span>
          </button>`).join('')}
      </div>

      <div class="scene-layout">
        <div class="scene-list">
          <div class="scene-list__head">
            <select class="input input--inline" data-episode-select>
              ${episodes.map((ep) => `<option value="${esc(ep.id)}" ${ep.id === selectedEpisode?.id ? 'selected' : ''}>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</option>`).join('')}
            </select>
            <button class="chip ${filter === 'all' ? 'is-active' : ''}" data-filter="all">All ${scenes.length}</button>
          </div>
          ${visible.length ? visible.map((scene) => renderSceneRow(p, scene, focused?.id === scene.id)) .join('') : empty(filter === 'all' ? 'No scenes' : 'Nothing in this status', filter === 'all' ? 'Add the first scene.' : 'Try another stage of the pipeline.', btn('Add scene', { action: 'add-scene', variant: 'primary', size: 'sm' }))}
        </div>

        <div class="scene-detail">
          ${focused ? renderDetail(p, focused) : '<div class="empty"><h3>Select a scene</h3></div>'}
        </div>
      </div>`;

    hydrateThumbs(root);

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) {
        routeTo('scene-manager', { episode: event.target.value });
        return;
      }
      const statusSelect = event.target.closest('[data-status-select]');
      if (statusSelect) {
        const sceneId = statusSelect.dataset.statusSelect;
        mutate((proj) => {
          const found = findScene(proj, sceneId);
          if (!found) return false;
          found.scene.status = statusSelect.value;
          return true;
        }, { silent: true });
        toast(`Status → ${SCENE_STATUS_LABEL[statusSelect.value]}`, 'success', 1400);
        routeTo('scene-manager', { episode: selectedEpisode?.id ?? '', scene: sceneId, ...(filter !== 'all' ? { status: filter } : {}) });
      }
    });

    root.addEventListener('click', (event) => {
      const filterBtn = event.target.closest('[data-filter]');
      if (filterBtn) {
        const value = filterBtn.dataset.filter;
        routeTo('scene-manager', { episode: selectedEpisode?.id ?? '', ...(value !== 'all' ? { status: value } : {}), ...(focused ? { scene: focused.id } : {}) });
        return;
      }
      const sceneBtn = event.target.closest('[data-scene-id]');
      if (sceneBtn && !event.target.closest('[data-action]')) {
        routeTo('scene-manager', { episode: selectedEpisode?.id ?? '', scene: sceneBtn.dataset.sceneId, ...(filter !== 'all' ? { status: filter } : {}) });
        return;
      }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'board') routeTo('storyboard', { episode: selectedEpisode?.id ?? '' });
      if (action === 'add-scene' && selectedEpisode) {
        mutate((proj) => {
          const ep = findEpisode(proj, selectedEpisode.id)?.episode;
          if (!ep) return false;
          ep.scenes.push({
            id: `sc_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
            name: `Scene ${ep.scenes.length + 1}`, number: ep.scenes.length + 1, locationId: null, characterIds: [],
            summary: '', status: 'idea', duration: 30, continuity: '', notes: '', shots: [], audio: { music: '', sfx: '', dialogue: [] },
          });
          return true;
        });
        toast('Scene added', 'success', 1400);
      }
      if (!focused) return;
      if (action === 'edit-scene') openSceneForm(p, focused);
      if (action === 'delete-scene') {
        confirmDelete({
          title: `Delete “${focused.name}”?`,
          message: `${(focused.shots ?? []).length} shots and ${(focused.audio?.dialogue ?? []).length} dialogue lines go with it.`,
          onConfirm: () => { deleteScene(focused.id); toast('Scene deleted', 'success'); routeTo('scene-manager', { episode: selectedEpisode?.id ?? '' }); },
        });
      }
      if (action === 'to-storyboard') routeTo('storyboard', { episode: selectedEpisode?.id ?? '', scene: focused.id });
      if (action === 'to-images') routeTo('image-prompts', { episode: selectedEpisode?.id ?? '', scene: focused.id });
      if (action === 'to-animation') routeTo('animation', { episode: selectedEpisode?.id ?? '', scene: focused.id });
      if (action === 'to-audio') routeTo('audio', { episode: selectedEpisode?.id ?? '', scene: focused.id });
      if (action === 'advance') {
        const index = SCENE_STATUS.indexOf(focused.status);
        const next = SCENE_STATUS[Math.min(SCENE_STATUS.length - 1, index + 1)];
        mutate((proj) => {
          const found = findScene(proj, focused.id);
          if (!found) return false;
          found.scene.status = next;
          return true;
        });
        toast(`Advanced to ${SCENE_STATUS_LABEL[next]}`, 'success', 1400);
        routeTo('scene-manager', { episode: selectedEpisode?.id ?? '', scene: focused.id });
      }
      if (action === 'add-shot') {
        mutate((proj) => {
          const found = findScene(proj, focused.id);
          if (!found) return false;
          found.scene.shots.push({
            id: `sh_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
            number: found.scene.shots.length + 1, description: '', cameraAngle: 'Eye level', shotSize: 'Medium shot',
            characterIds: [...found.scene.characterIds], action: '', expression: '', dialogue: '', sfx: '',
            duration: 3, animationNotes: '', imagePrompt: '', animationPrompt: '', imageAssetId: null, animationAssetId: null, approved: false,
          });
          return true;
        });
        toast('Shot added', 'success', 1400);
      }
    });
  },
};

function renderSceneRow(p, scene, active) {
  const location = p.locations.find((l) => l.id === scene.locationId);
  const tone = STATUS_TONE[scene.status] ?? '';
  return `
    <button class="scene-row ${active ? 'is-active' : ''}" data-scene-id="${esc(scene.id)}">
      <span class="scene-row__num">${String(scene.number).padStart(2, '0')}</span>
      <span class="scene-row__body">
        <b>${esc(scene.name)}</b>
        <span>${icon('pin', 11)}${esc(location?.name ?? 'No location')} · ${(scene.shots ?? []).length} shots · ${formatDuration(scene.duration)}</span>
      </span>
      <span class="pill ${tone ? `pill--${tone}` : ''}"><i></i>${esc(SCENE_STATUS_LABEL[scene.status] ?? scene.status)}</span>
    </button>`;
}

function renderDetail(p, scene) {
  const location = p.locations.find((l) => l.id === scene.locationId);
  const cast = (scene.characterIds ?? []).map((id) => p.characters.find((c) => c.id === id)).filter(Boolean);
  const index = SCENE_STATUS.indexOf(scene.status);
  const next = SCENE_STATUS[Math.min(SCENE_STATUS.length - 1, index + 1)];
  return `
    ${card({
      className: 'scene-hero',
      body: `
        <div class="scene-hero__top">
          <div>
            <span class="page-head__eyebrow">Scene ${String(scene.number).padStart(2, '0')}</span>
            <h2>${esc(scene.name)}</h2>
            <p class="muted">${esc(location?.name ?? 'No location')} · ${formatDuration(scene.duration)} · ${(scene.shots ?? []).length} shots</p>
          </div>
          <div class="scene-hero__status">
            <select class="input" data-status-select="${esc(scene.id)}">
              ${SCENE_STATUS.map((s) => `<option value="${s}" ${s === scene.status ? 'selected' : ''}>${esc(SCENE_STATUS_LABEL[s])}</option>`).join('')}
            </select>
            ${btn(`Advance → ${SCENE_STATUS_LABEL[next]}`, { action: 'advance', variant: 'primary', size: 'sm', iconName: 'arrowRight' })}
          </div>
        </div>
        <p class="scene-hero__summary">${esc(scene.summary || 'No summary yet — open the scene to describe what happens.')}</p>
        <div class="scene-hero__actions">
          ${btn('Edit scene', { action: 'edit-scene', variant: 'ghost', size: 'sm', iconName: 'edit' })}
          ${btn('Storyboard', { action: 'to-storyboard', variant: 'ghost', size: 'sm', iconName: 'board2' })}
          ${btn('Image prompts', { action: 'to-images', variant: 'ghost', size: 'sm', iconName: 'image' })}
          ${btn('Animation', { action: 'to-animation', variant: 'ghost', size: 'sm', iconName: 'motion' })}
          ${btn('Audio', { action: 'to-audio', variant: 'ghost', size: 'sm', iconName: 'mic' })}
          <button class="icon-btn icon-btn--danger" data-action="delete-scene" title="Delete scene">${icon('trash', 14)}</button>
        </div>`,
    })}

    <div class="two-col">
      <div class="stack">
        ${card({
          title: 'Shot breakdown',
          flush: true,
          actions: btn('Add shot', { action: 'add-shot', variant: 'ghost', size: 'sm', iconName: 'plus' }),
          body: scene.shots.length ? `
            <div class="shot-list">
              ${scene.shots.map((shot) => `
                <div class="shot-row">
                  <span class="shot-row__art" data-thumb="${esc(shot.imageAssetId ?? '')}">${!shot.imageAssetId ? icon('image', 13) : ''}</span>
                  <div class="shot-row__body">
                    <b>SH${String(shot.number).padStart(2, '0')} · ${esc(shot.shotSize)}</b>
                    <span>${esc(shot.action || shot.description || '—')}</span>
                    ${shot.dialogue ? `<em>${esc(shot.dialogue)}</em>` : ''}
                  </div>
                  <span class="shot-row__meta">${shot.duration}s<br>${shot.approved ? `<span class="dot dot--green" title="approved"></span>` : `<span class="dot dot--yellow" title="pending"></span>`}</span>
                </div>`).join('')}
            </div>` : `<p class="muted" style="padding:14px">No shots yet. Open the Storyboard Studio to add them.</p>`,
        })}

        ${card({
          title: 'Continuity for this scene',
          body: scene.continuity ? `<p>${esc(scene.continuity)}</p>` : `<p class="muted">No continuity note.</p>`,
        })}
      </div>

      <div class="stack">
        ${card({
          title: 'Cast',
          body: cast.length ? `<div class="cast-mini">${cast.map((c) => `
            <a class="cast-mini__item" href="#/characters?character=${esc(c.id)}">
              <span class="cast-mini__art" data-thumb="${esc(c.primaryReferenceId ?? '')}">${!c.primaryReferenceId ? esc(c.name.slice(0, 1)) : ''}</span>
              <span><b>${esc(c.name)}</b><span>${esc(c.role)}</span></span>
            </a>`).join('')}</div>` : `<p class="muted">No characters cast in this scene.</p>`,
        })}

        ${card({
          title: 'Dialogue',
          sub: `${(scene.audio?.dialogue ?? []).length} recorded line${(scene.audio?.dialogue ?? []).length === 1 ? '' : 's'}`,
          body: (scene.audio?.dialogue ?? []).length ? `<ul class="dialogue-list">
            ${(scene.audio.dialogue ?? []).map((line) => {
              const c = p.characters.find((x) => x.id === line.characterId);
              return `<li><b>${esc(c?.name ?? 'Unknown')}</b><span>${esc(line.text)}</span>${line.assetId ? `<span class="dot dot--green" title="recorded"></span>` : `<span class="dot dot--yellow" title="unrecorded"></span>`}</li>`;
            }).join('')}
          </ul>` : `<p class="muted">No dialogue lines. Add them in Voice &amp; Audio.</p>`,
        })}

        ${card({
          title: 'Audio notes',
          body: `<dl class="defs">
            <div class="def"><dt>Music</dt><dd>${esc(scene.audio?.music || '—')}</dd></div>
            <div class="def"><dt>SFX</dt><dd>${esc(scene.audio?.sfx || '—')}</dd></div>
          </dl>`,
        })}
      </div>
    </div>`;
}

function openSceneForm(p, scene) {
  openModal({
    title: `Edit “${scene.name}”`,
    size: 'md',
    render: () => `
      <form class="form-grid" data-scene-form>
        ${field({ label: 'Name', name: 'name', value: scene.name, required: true })}
        ${field({ label: 'Location', name: 'locationId', value: scene.locationId ?? '', options: [{ value: '', label: '— none —' }, ...p.locations.map((l) => ({ value: l.id, label: l.name }))] })}
        ${field({ label: 'Summary', name: 'summary', value: scene.summary, rows: 3 })}
        ${field({ label: 'Duration (seconds)', name: 'duration', value: scene.duration, type: 'number' })}
        ${field({ label: 'Continuity note', name: 'continuity', value: scene.continuity, rows: 2 })}
        ${field({ label: 'Music', name: 'music', value: scene.audio?.music ?? '' })}
        ${field({ label: 'SFX', name: 'sfx', value: scene.audio?.sfx ?? '' })}
        ${field({ label: 'Notes', name: 'notes', value: scene.notes, rows: 2 })}
      </form>
      <div class="field">
        <span class="field__label">Cast</span>
        <div class="check-grid">
          ${p.characters.map((c) => `<label class="check"><input type="checkbox" name="cast" value="${esc(c.id)}" ${(scene.characterIds ?? []).includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('') || '<span class="muted">No characters.</span>'}
        </div>
      </div>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save scene</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-scene-form]'));
        const cast = [...root.querySelectorAll('[name="cast"]:checked')].map((node) => node.value);
        mutate((proj) => {
          const found = findScene(proj, scene.id);
          if (!found) return false;
          Object.assign(found.scene, {
            name: values.name.trim() || found.scene.name,
            locationId: values.locationId || null,
            summary: values.summary,
            duration: Number(values.duration) || 30,
            continuity: values.continuity,
            notes: values.notes,
            characterIds: cast,
          });
          found.scene.audio = { ...found.scene.audio, music: values.music, sfx: values.sfx };
          return true;
        });
        api.close(true);
        toast('Scene saved', 'success');
      });
    },
  });
}
