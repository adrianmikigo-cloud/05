// Episode Manager — production overview, scene assembly and publishing state.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import {
  allEpisodes, episodeProgress, episodeGaps, SCENE_STATUS, SCENE_STATUS_LABEL, focusEpisode,
} from '../model.js';
import { mutate, deleteEpisode } from '../state.js';
import { pageHead, card, btn, empty, confirmDelete, field, hydrateThumbs, dropzone, wireDropzones } from './_shared.js';
import { routeTo } from '../app.js';
import { formatDate, formatDuration } from '../utils.js';

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const selected = params.episode ? episodes.find((e) => e.id === params.episode) : focusEpisode(p);

    root.innerHTML = `
      ${pageHead({
        title: 'Episodes',
        sub: `${episodes.length} episodes · ${episodes.filter((e) => e.status === 'done').length} finished · ${episodes.filter((e) => e.status !== 'done').length} in production`,
        actions: btn('Auto Episode wizard', { action: 'wizard', iconName: 'wand', variant: 'primary' }),
      })}

      <div class="ep-layout">
        <aside class="ep-index">
          <div class="ep-index__head">
            <span>All episodes</span>
            <span class="muted">${episodes.length}</span>
          </div>
          <div class="ep-index__list">
            ${episodes.map((ep) => {
              const pct = episodeProgress(ep);
              return `
                <button class="ep-index__item ${selected?.id === ep.id ? 'is-active' : ''}" data-episode="${esc(ep.id)}">
                  <span class="ep-index__num">${String(ep.number).padStart(2, '0')}</span>
                  <span class="ep-index__body">
                    <b>${esc(ep.name)}</b>
                    <span>${esc(ep.status)} · ${(ep.scenes ?? []).length} scenes · ${pct}%</span>
                  </span>
                </button>`;
            }).join('') || '<p class="muted" style="padding:12px">No episodes.</p>'}
          </div>
        </aside>

        <div class="ep-detail">
          ${selected ? renderDetail(p, selected) : empty('No episodes yet', 'Create a series and add an episode.', btn('Open series', { href: '#/series', variant: 'primary', size: 'sm' }))}
        </div>
      </div>`;

    hydrateThumbs(root);
    if (selected) wireDropzones(root);

    root.addEventListener('click', (event) => {
      const episodeBtn = event.target.closest('[data-episode]');
      if (episodeBtn && !event.target.closest('[data-action]')) {
        routeTo('episodes', { episode: episodeBtn.dataset.episode });
        return;
      }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl || !selected) {
        if (actionEl?.dataset.action === 'wizard') routeTo('auto-episode', {});
        return;
      }
      const action = actionEl.dataset.action;
      if (action === 'wizard') routeTo('auto-episode', { episode: selected.id });
      if (action === 'edit-episode') openEpisodeForm(selected);
      if (action === 'delete-episode') {
        confirmDelete({
          title: `Delete “${selected.name}”?`,
          message: `${(selected.scenes ?? []).length} scenes will be removed with it.`,
          onConfirm: () => { deleteEpisode(selected.id); toast('Episode deleted', 'success'); routeTo('episodes'); },
        });
      }
      if (action === 'add-scene') {
        mutate((proj) => {
          const ep = findEp(proj, selected.id);
          if (!ep) return false;
          ep.scenes.push({
            id: `sc_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
            name: `Scene ${ep.scenes.length + 1}`, number: ep.scenes.length + 1, locationId: null,
            characterIds: [], summary: '', status: 'idea', duration: 30, continuity: '', notes: '', shots: [],
            audio: { music: '', sfx: '', dialogue: [] },
          });
          return true;
        });
        toast('Scene added', 'success');
      }
      if (action === 'open-scene') routeTo('scene-manager', { scene: actionEl.dataset.scene, episode: selected.id });
      if (action === 'storyboard') routeTo('storyboard', { episode: selected.id });
      if (action === 'script') routeTo('script', { episode: selected.id });
    });

    // Scene status quick-change
    root.addEventListener('change', (event) => {
      const select = event.target.closest('[data-scene-status]');
      if (!select) return;
      const sceneId = select.dataset.sceneStatus;
      mutate((proj) => {
        for (const series of proj.series) for (const season of series.seasons) for (const episode of season.episodes) {
          const scene = (episode.scenes ?? []).find((s) => s.id === sceneId);
          if (scene) { scene.status = select.value; return true; }
        }
        return false;
      }, { silent: true });
      toast('Scene status updated', 'success', 1500);
    });
  },
};

function findEp(project, id) {
  for (const series of project.series) for (const season of series.seasons) {
    const ep = season.episodes.find((e) => e.id === id);
    if (ep) return ep;
  }
  return null;
}

function renderDetail(p, ep) {
  const scenes = ep.scenes ?? [];
  const shots = scenes.reduce((n, s) => n + (s.shots ?? []).length, 0);
  const pct = episodeProgress(ep);
  const gaps = episodeGaps(p, ep);
  const duration = scenes.reduce((n, s) => n + (Number(s.duration) || 0), 0);

  return `
    ${card({
      className: 'ep-hero',
      body: `
        <div class="ep-hero__grid">
          <div class="ep-hero__art" data-thumb="${esc(ep.thumbnail ?? '')}">
            ${!ep.thumbnail ? icon('clapper', 24) : ''}
            <span class="ep-hero__badge">EP${String(ep.number).padStart(2, '0')}</span>
          </div>
          <div class="ep-hero__info">
            <div class="ep-hero__title">
              <h2>${esc(ep.name)}</h2>
              <span class="pill pill--${ep.status === 'done' ? 'green' : 'orange'}"><i></i>${esc(ep.status)}</span>
            </div>
            <p>${esc(ep.description || 'No description yet.')}</p>
            <div class="mini-grid">
              <div><span>Scenes</span><b>${scenes.length}</b></div>
              <div><span>Shots</span><b>${shots}</b></div>
              <div><span>Runtime</span><b>${formatDuration(duration)}</b></div>
              <div><span>Target</span><b>${ep.duration ?? 5} min</b></div>
            </div>
            <div class="ep-hero__actions">
              ${btn('Scene manager', { action: 'open-scene', variant: 'ghost', size: 'sm', iconName: 'clapper', attrs: `data-scene="${esc(scenes[0]?.id ?? '')}"` })}
              ${btn('Storyboard', { action: 'storyboard', variant: 'ghost', size: 'sm', iconName: 'board2' })}
              ${btn('Script', { action: 'script', variant: 'ghost', size: 'sm', iconName: 'script' })}
              ${btn('Edit', { action: 'edit-episode', variant: 'ghost', size: 'sm', iconName: 'edit' })}
              <button class="icon-btn icon-btn--danger" data-action="delete-episode" title="Delete episode">${icon('trash', 14)}</button>
            </div>
          </div>
          <div class="ep-hero__progress">
            <div class="ring" style="--pct:${pct}">
              <span>${pct}<em>%</em></span>
            </div>
            <span class="muted">production</span>
          </div>
        </div>`,
    })}

    <div class="two-col">
      ${card({
        title: 'Scene list',
        sub: 'Status changes save instantly.',
        flush: true,
        actions: btn('Add scene', { action: 'add-scene', variant: 'primary', size: 'sm', iconName: 'plus' }),
        body: scenes.length ? `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>#</th><th>Scene</th><th>Location</th><th>Shots</th><th>Duration</th><th>Status</th><th></th></tr></thead>
              <tbody>
                ${scenes.map((scene) => `
                  <tr>
                    <td class="mono">${String(scene.number).padStart(2, '0')}</td>
                    <td><b>${esc(scene.name)}</b><span class="muted block">${esc(scene.summary ? scene.summary.slice(0, 70) : '—')}</span></td>
                    <td>${esc(p.locations.find((l) => l.id === scene.locationId)?.name ?? '—')}</td>
                    <td>${(scene.shots ?? []).length}</td>
                    <td>${formatDuration(scene.duration)}</td>
                    <td>
                      <select class="input input--tiny" data-scene-status="${esc(scene.id)}">
                        ${SCENE_STATUS.map((s) => `<option value="${s}" ${s === scene.status ? 'selected' : ''}>${esc(SCENE_STATUS_LABEL[s])}</option>`).join('')}
                      </select>
                    </td>
                    <td><button class="icon-btn" data-action="open-scene" data-scene="${esc(scene.id)}" title="Open scene">${icon('arrowRight', 14)}</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : empty('No scenes', 'Add the first scene to start the pipeline.', btn('Add scene', { action: 'add-scene', variant: 'primary', size: 'sm' })),
      })}

      <div class="stack">
        ${card({
          title: 'What is missing',
          sub: `${gaps.length} requirement${gaps.length === 1 ? '' : 's'} unmet`,
          body: gaps.length ? `
            <ul class="check-list">
              ${gaps.map((gap) => `<li class="check-list__item is-missing"><span class="check-list__box">${icon('x', 12)}</span><span>${esc(gap.label)}</span>${gap.count ? `<em>${gap.count}</em>` : ''}</li>`).join('')}
            </ul>` : `
            <div class="callout callout--ok">${icon('check', 15)}<div>Every tracked requirement is met for this episode.</div></div>`,
        })}

        ${card({
          title: 'Publishing',
          body: `
            <dl class="defs">
              <div class="def"><dt>Title</dt><dd>${esc(ep.publishing?.title || '—')}</dd></div>
              <div class="def"><dt>Scheduled</dt><dd>${esc(formatDate(ep.publishing?.scheduledFor))}</dd></div>
              <div class="def"><dt>Playlist</dt><dd>${esc(ep.publishing?.playlist || '—')}</dd></div>
            </dl>
            <div style="margin-top:10px">${btn('Open publisher', { href: `#/publishing?episode=${esc(ep.id)}`, variant: 'ghost', size: 'sm', iconName: 'youtube' })}</div>`,
        })}

        ${card({
          title: 'Episode thumbnail',
          body: `${dropzone({ id: 'ep-thumb', label: 'Upload episode thumbnail', hint: '1280×720 recommended', folder: 'BRANDING', links: { episodeId: ep.id }, multiple: false, accept: 'image/*' })}
            <p class="muted" style="font-size:12px;margin-top:10px">Uploads go to the library and can be attached in Thumbnail Studio.</p>`,
        })}
      </div>
    </div>`;
}

function openEpisodeForm(ep) {
  openModal({
    title: `Edit “${ep.name}”`,
    size: 'md',
    render: () => `
      <form class="form-grid" data-ep-form>
        ${field({ label: 'Name', name: 'name', value: ep.name, required: true })}
        ${field({ label: 'Number', name: 'number', value: ep.number, type: 'number' })}
        ${field({ label: 'Description', name: 'description', value: ep.description, rows: 3 })}
        ${field({ label: 'Target length (minutes)', name: 'duration', value: ep.duration, type: 'number' })}
        ${field({ label: 'Status', name: 'status', value: ep.status, options: ['concept', 'story', 'script', 'storyboard', 'images', 'animation', 'audio', 'editing', 'publishing', 'done'] })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-ep-form]'));
        mutate((proj) => {
          const target = findEp(proj, ep.id);
          if (!target) return false;
          Object.assign(target, {
            name: values.name.trim() || target.name,
            number: Number(values.number) || target.number,
            description: values.description,
            duration: Number(values.duration) || 5,
            status: values.status,
          });
          return true;
        });
        api.close(true);
        toast('Episode saved', 'success');
        routeTo('episodes', { episode: ep.id });
      });
    },
  });
}
