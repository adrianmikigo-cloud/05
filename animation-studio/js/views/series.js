// Series → Seasons → Episodes tree, with per-level management.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { episodeProgress, findSeries } from '../model.js';
import { mutate, addSeries, addSeason, addEpisode, deleteSeason, deleteEpisode, project } from '../state.js';
import { pageHead, card, btn, empty, confirmDelete, field, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';
import { uid, nowIso } from '../model.js';

export default {
  async render(root, { project: p, params }) {
    const selectedSeries = params.series ? findSeries(p, params.series) : p.series[0];

    root.innerHTML = `
      ${pageHead({
        title: 'Series & Seasons',
        sub: `${p.series.length} series · ${p.series.reduce((n, s) => n + s.seasons.length, 0)} seasons · ${p.series.reduce((n, s) => n + s.seasons.reduce((m, se) => m + se.episodes.length, 0), 0)} episodes`,
        actions: btn('New series', { action: 'new-series', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="split">
        <div class="split__list">
          ${p.series.length ? p.series.map((series) => {
            const episodeCount = series.seasons.reduce((n, se) => n + se.episodes.length, 0);
            const active = selectedSeries?.id === series.id;
            return `
              <button class="list-item ${active ? 'is-active' : ''}" data-select="${esc(series.id)}">
                <span class="list-item__art" data-thumb="${esc(series.cover ?? '')}">${!series.cover ? icon('tree', 15) : ''}</span>
                <span class="list-item__main"><b>${esc(series.name)}</b><span>${series.seasons.length} seasons · ${episodeCount} episodes</span></span>
                ${icon('chevron', 14)}
              </button>`;
          }).join('') : empty('No series yet', 'A series groups seasons and episodes.', btn('Create series', { action: 'new-series', variant: 'primary', size: 'sm' }))}
        </div>

        <div class="split__main">
          ${selectedSeries ? renderSeriesDetail(selectedSeries) : ''}
        </div>
      </div>`;

    hydrateThumbs(root);

    root.addEventListener('click', (event) => {
      const select = event.target.closest('[data-select]');
      if (select) { routeTo('series', { series: select.dataset.select }); return; }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const seriesId = actionEl.dataset.series ?? selectedSeries?.id;
      const series = findSeries(p, seriesId);

      if (action === 'new-series') openSeriesDialog(null);
      if (action === 'edit-series' && series) openSeriesDialog(series);
      if (action === 'new-season' && series) {
        mutate((proj) => {
          const target = findSeries(proj, series.id);
          if (!target) return false;
          target.seasons.push({
            id: uid('sea'),
            name: `Season ${String(target.seasons.length + 1).padStart(2, '0')}`,
            description: '', order: target.seasons.length + 1, episodes: [],
          });
          return true;
        });
        toast('Season added', 'success');
      }
      if (action === 'new-episode') {
        const seasonId = actionEl.dataset.season;
        mutate((proj) => {
          const target = findSeries(proj, series.id);
          const season = target?.seasons.find((s) => s.id === seasonId);
          if (!season) return false;
          const number = season.episodes.length + 1;
          season.episodes.push({
            id: uid('ep'), name: `Episode ${number}`, number, description: '', duration: 5, status: 'concept',
            script: { scenes: [] }, scenes: [], storyId: null,
            editing: { notes: '', subtitles: '', transitions: '', sequence: [] },
            publishing: { title: '', description: '', tags: '', hashtags: '', playlist: '', scheduledFor: '', pinnedComment: '', social: '', checklist: { video: false, audio: false, subtitles: false, thumbnail: false, description: false, license: false, playback: false } },
            thumbnail: null, createdAt: nowIso(),
          });
          return true;
        });
        toast('Episode added', 'success');
      }
      if (action === 'delete-season') {
        const seasonId = actionEl.dataset.season;
        const season = series?.seasons.find((s) => s.id === seasonId);
        if (!season) return;
        confirmDelete({
          title: `Delete ${season.name}?`,
          message: `This also deletes ${season.episodes.length} episode${season.episodes.length === 1 ? '' : 's'} and every scene inside them.`,
          detail: 'The rest of the project — characters, locations, assets — is untouched.',
          onConfirm: () => { deleteSeason(series.id, seasonId); toast('Season deleted', 'success'); routeTo('series', { series: series.id }); },
        });
      }
      if (action === 'delete-episode') {
        const episodeId = actionEl.dataset.episode;
        const episode = series?.seasons.flatMap((s) => s.episodes).find((e) => e.id === episodeId);
        if (!episode) return;
        confirmDelete({
          title: `Delete “${episode.name}”?`,
          message: `${(episode.scenes ?? []).length} scenes and ${(episode.scenes ?? []).reduce((n, s) => n + (s.shots ?? []).length, 0)} shots will be removed.`,
          onConfirm: () => { deleteEpisode(episodeId); toast('Episode deleted', 'success'); },
        });
      }
      if (action === 'rename-episode') {
        const episodeId = actionEl.dataset.episode;
        openEpisodeDialog(series.id, episodeId);
      }
      if (action === 'open-episode') routeTo('episodes', { episode: actionEl.dataset.episode });
    });
  },
};

function renderSeriesDetail(series) {
  const totalEpisodes = series.seasons.reduce((n, s) => n + s.episodes.length, 0);
  return `
    ${card({
      title: series.name,
      sub: series.description || 'No description yet',
      actions: `${btn('Edit series', { action: 'edit-series', variant: 'ghost', size: 'sm', iconName: 'edit' })}
                ${btn('Add season', { action: 'new-season', variant: 'primary', size: 'sm', iconName: 'plus' })}`,
      body: `
        <div class="meta-strip">
          <span>${icon('film', 13)} ${totalEpisodes} episodes</span>
          <span>${icon('tree', 13)} ${series.seasons.length} seasons</span>
          <span>${icon('image', 13)} ${series.cover ? 'Key art set' : 'No key art'}</span>
          <span class="pill pill--${series.status === 'active' ? 'green' : 'violet'}"><i></i>${esc(series.status)}</span>
        </div>
        ${series.rules ? `<div class="callout callout--info" style="margin-top:12px">${icon('shield', 15)}<div><b>Series rules.</b> ${esc(series.rules)}</div></div>` : ''}`,
    })}

    <div class="season-list">
      ${series.seasons.length ? series.seasons.map((season) => `
        <section class="season">
          <header class="season__head">
            <div>
              <h3>${esc(season.name)}</h3>
              <p>${esc(season.description || 'No description')}</p>
            </div>
            <div class="season__actions">
              ${btn('Episode', { action: 'new-episode', variant: 'ghost', size: 'sm', iconName: 'plus', attrs: `data-season="${esc(season.id)}" data-series="${esc(series.id)}"` })}
              <button class="icon-btn icon-btn--danger" data-action="delete-season" data-season="${esc(season.id)}" data-series="${esc(series.id)}" title="Delete season">${icon('trash', 14)}</button>
            </div>
          </header>
          ${season.episodes.length ? `
            <div class="ep-grid">
              ${season.episodes.map((ep) => {
                const pct = episodeProgress(ep);
                return `
                  <article class="ep-card">
                    <button class="ep-card__art" data-thumb="${esc(ep.thumbnail ?? '')}" data-action="open-episode" data-episode="${esc(ep.id)}">
                      ${!ep.thumbnail ? `<span>${icon('clapper', 18)}</span>` : ''}
                      <em class="ep-card__num">EP${String(ep.number).padStart(2, '0')}</em>
                    </button>
                    <div class="ep-card__body">
                      <b>${esc(ep.name)}</b>
                      <span class="muted">${esc(ep.description ? ep.description.slice(0, 70) : 'No description')}${ep.description?.length > 70 ? '…' : ''}</span>
                      <div class="ep-card__meta">
                        <span class="pill pill--${ep.status === 'done' ? 'green' : ep.status === 'concept' ? '' : 'orange'}"><i></i>${esc(ep.status)}</span>
                        <span>${(ep.scenes ?? []).length} scenes</span>
                        <span>${pct}%</span>
                      </div>
                      <div class="ep-card__bar"><span style="width:${pct}%"></span></div>
                      <div class="ep-card__actions">
                        <button class="icon-btn" data-action="rename-episode" data-episode="${esc(ep.id)}" data-series="${esc(series.id)}" title="Edit episode">${icon('edit', 13)}</button>
                        <button class="icon-btn icon-btn--danger" data-action="delete-episode" data-episode="${esc(ep.id)}" data-series="${esc(series.id)}" title="Delete episode">${icon('trash', 13)}</button>
                      </div>
                    </div>
                  </article>`;
              }).join('')}
            </div>` : `<p class="muted" style="padding:12px 16px">No episodes in this season yet.</p>`}
        </section>`).join('') : empty('No seasons', 'Add a season to start scheduling episodes.', btn('Add season', { action: 'new-season', variant: 'primary', size: 'sm' }))}
    </div>`;
}

function openSeriesDialog(series) {
  const editing = Boolean(series);
  openModal({
    title: editing ? 'Edit series' : 'New series',
    size: 'md',
    render: () => `
      <form class="form-grid" data-series-form>
        ${field({ label: 'Series name', name: 'name', value: series?.name ?? '', required: true })}
        ${field({ label: 'Description', name: 'description', value: series?.description ?? '', rows: 3 })}
        ${field({ label: 'Genre', name: 'genre', value: series?.genre ?? '', options: ['', 'Comedy', 'Adventure', 'Fantasy', 'Sci-fi', 'Mystery', 'Musical', 'Educational'] })}
        ${field({ label: 'Animation style', name: 'animationStyle', value: series?.animationStyle ?? '2D frame-by-frame', options: ['2D frame-by-frame', '2D rigged', '3D', 'Cut-out', 'Mixed'] })}
        ${field({ label: 'Series rules', name: 'rules', value: series?.rules ?? '', rows: 3, hint: 'Continuity rules that every episode must respect.' })}
        ${field({ label: 'Prompt instructions', name: 'promptInstructions', value: series?.promptInstructions ?? '', rows: 3, hint: 'Appended to image prompts for this series.' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Cancel</button>
        <button class="btn btn--primary" data-ok>${editing ? 'Save' : 'Create'}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-series-form]'));
        if (!values.name.trim()) { toast('Series needs a name', 'error'); return; }
        if (editing) {
          mutate((proj) => {
            const target = findSeries(proj, series.id);
            if (!target) return false;
            Object.assign(target, values);
            return true;
          });
          toast('Series updated', 'success');
          api.close(true);
        } else {
          const created = mutate((proj) => {
            const next = {
              id: uid('ser'), name: values.name.trim(), description: values.description, genre: values.genre,
              style: proj.style, animationStyle: values.animationStyle, language: proj.language, audience: proj.audience,
              cover: null, logo: null, rules: values.rules, promptInstructions: values.promptInstructions,
              status: 'active', seasons: [],
            };
            proj.series.push(next);
            return next;
          });
          api.close(created);
          toast('Series created', 'success');
          if (created) routeTo('series', { series: created.id });
        }
      });
    },
  });
}

function openEpisodeDialog(seriesId, episodeId) {
  const p = project();
  const series = findSeries(p, seriesId);
  const episode = series?.seasons.flatMap((s) => s.episodes).find((e) => e.id === episodeId);
  if (!episode) return;
  openModal({
    title: `Edit “${episode.name}”`,
    size: 'md',
    render: () => `
      <form class="form-grid" data-ep-form>
        ${field({ label: 'Episode name', name: 'name', value: episode.name, required: true })}
        ${field({ label: 'Episode number', name: 'number', value: episode.number, type: 'number' })}
        ${field({ label: 'Description', name: 'description', value: episode.description, rows: 3 })}
        ${field({ label: 'Target length (minutes)', name: 'duration', value: episode.duration, type: 'number' })}
        ${field({ label: 'Status', name: 'status', value: episode.status, options: ['concept', 'story', 'script', 'storyboard', 'images', 'animation', 'audio', 'editing', 'publishing', 'done'] })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Cancel</button>
        <button class="btn btn--primary" data-ok>Save</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-ep-form]'));
        mutate((proj) => {
          const episodeFound = proj.series
            .flatMap((s) => s.seasons.flatMap((se) => se.episodes.map((e) => ({ episode: e }))))
            .find((x) => x.episode.id === episodeId);
          if (!episodeFound) return false;
          Object.assign(episodeFound.episode, {
            name: values.name.trim() || episodeFound.episode.name,
            number: Number(values.number) || episodeFound.episode.number,
            description: values.description,
            duration: Number(values.duration) || 5,
            status: values.status,
          });
          return true;
        });
        api.close(true);
        toast('Episode updated', 'success');
      });
    },
  });
}
